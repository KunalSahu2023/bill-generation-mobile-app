import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/Themed';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Card from '@/components/Card';
import Chip from '@/components/Chip';
import Markdown from '@/components/Markdown';
import { useAppStore } from '@/store/useAppStore';
import { shortDate } from '@/utils/format';
import { confirm } from '@/utils/notify';
import { useColors } from '@/theme';
import { demoLocked } from '@/config/variant';

type Tool = { label: string; text?: string; icon?: keyof typeof Ionicons.glyphMap; before: string; after?: string; line?: boolean };

/** Toolbar buttons insert Markdown around the selection (or at the start of the line). */
const TOOLS: Tool[] = [
  { label: 'Bold', text: 'B', before: '**', after: '**' },
  { label: 'Italic', text: 'I', before: '_', after: '_' },
  { label: 'Heading', text: 'H', before: '# ', line: true },
  { label: 'Bullet list', icon: 'list', before: '- ', line: true },
  { label: 'Numbered list', text: '1.', before: '1. ', line: true },
];

export default function Notes() {
  const colors = useColors();
  const notes = useAppStore(s => s.notes);
  const bills = useAppStore(s => s.bills);
  const { addNote, updateNote, deleteNote, toggleChecklistItem, addChecklistItem, removeChecklistItem } = useAppStore.getState();
  const params = useLocalSearchParams<{ open?: string }>();

  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState<string | undefined>(notes.find(n => !n.pinned)?.id ?? notes[0]?.id);
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [sel, setSel] = useState({ start: 0, end: 0 });
  const [newItem, setNewItem] = useState('');
  const [linking, setLinking] = useState(false);
  const [height, setHeight] = useState(140);

  // Bill detail → "Notes" opens a specific note (adjust state during render when the param changes)
  const [seenOpen, setSeenOpen] = useState<string | undefined>();
  if (params.open !== seenOpen) {
    setSeenOpen(params.open);
    if (params.open && notes.some(n => n.id === params.open)) {
      setSelectedId(params.open);
      setMode('preview');
    }
  }

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (!s) return list;
    return list.filter(n => (n.title + ' ' + n.body + ' ' + n.tags.join(' ')).toLowerCase().includes(s));
  }, [q, notes]);

  const pinned = filtered.filter(n => n.pinned);
  const others = filtered.filter(n => !n.pinned);
  // If search hides the selected note, show the first match instead
  const note = filtered.find(n => n.id === selectedId) ?? filtered[0];
  const linkedBill = note?.billId ? bills.find(b => b.id === note.billId) : undefined;
  const checklist = note?.checklist ?? [];
  const done = checklist.filter(c => c.done).length;

  const create = () => {
    if (demoLocked('Creating notes')) return;
    const id = addNote();
    setQ('');
    setSelectedId(id);
    setMode('edit');
  };

  const applyTool = (t: Tool) => {
    if (!note) return;
    const body = note.body;
    let next: string;
    let cursor: number;
    if (t.line) {
      const lineStart = body.lastIndexOf('\n', sel.start - 1) + 1;
      next = body.slice(0, lineStart) + t.before + body.slice(lineStart);
      cursor = sel.start + t.before.length;
    } else {
      const picked = body.slice(sel.start, sel.end) || 'text';
      next = body.slice(0, sel.start) + t.before + picked + (t.after ?? '') + body.slice(sel.end);
      cursor = sel.start + t.before.length + picked.length + (t.after ?? '').length;
    }
    updateNote(note.id, { body: next });
    setSel({ start: cursor, end: cursor });
  };

  const addItem = () => {
    if (!note || !newItem.trim()) return;
    addChecklistItem(note.id, newItem.trim());
    setNewItem('');
  };

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
      {/* Search + new */}
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <TextInput placeholder="Search notes, tags…" value={q} onChangeText={setQ} placeholderTextColor={colors.textMuted}
          style={{ flex: 1, minWidth: 0, backgroundColor: colors.neutralTint, borderRadius: 999, paddingHorizontal: 16, height: 44 }} />
        <Pressable onPress={create} style={{ height: 44, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.primary, justifyContent: 'center' }}>
          <Text style={{ fontWeight: '700', color: '#fff' }}>+ New</Text>
        </Pressable>
      </View>

      {/* Pinned */}
      {pinned.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {pinned.map(n => {
            const c = n.checklist ?? [];
            return (
              <Pressable key={n.id} onPress={() => { setSelectedId(n.id); setMode('preview'); }}
                style={{ width: 165, padding: 12, gap: 4, borderRadius: 12, borderWidth: 1,
                  borderColor: note?.id === n.id ? colors.primary : colors.warningBorder, backgroundColor: colors.warningTint }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: colors.warningDark }}>📌 PINNED</Text>
                <Text style={{ fontSize: 13, fontWeight: '600' }} numberOfLines={1}>{n.title}</Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }}>
                  {c.length ? `${c.filter(x => x.done).length} of ${c.length} done` : n.tags[0] ? `#${n.tags[0]}` : 'Note'} · {shortDate(n.updatedAt)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {/* Other notes */}
      {others.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {others.map(n => <Chip key={n.id} label={n.title} active={note?.id === n.id} onPress={() => { setSelectedId(n.id); setMode('preview'); }} />)}
        </ScrollView>
      )}

      {filtered.length === 0 && (
        <View style={{ alignItems: 'center', marginTop: 20, gap: 10 }}>
          <Text style={{ color: colors.textMuted }}>{q ? `No notes match “${q}”` : 'No notes yet'}</Text>
          <Pressable onPress={create}><Text style={{ color: colors.primaryDark, fontWeight: '700' }}>+ Write your first note</Text></Pressable>
        </View>
      )}

      {/* Open note */}
      {note && (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {/* Top bar: edit/preview, pin, delete */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 6,
            borderBottomWidth: 1, borderColor: colors.border, backgroundColor: colors.bg }}>
            {(['preview', 'edit'] as const).map(m => (
              <Pressable key={m} onPress={() => (m === 'edit' && demoLocked('Editing notes')) || setMode(m)}
                style={{ paddingHorizontal: 12, height: 34, borderRadius: 8, justifyContent: 'center', backgroundColor: mode === m ? colors.border : 'transparent' }}>
                <Text style={{ fontWeight: '600' }}>{m === 'edit' ? 'Edit' : 'Preview'}</Text>
              </Pressable>
            ))}
            <View style={{ flex: 1 }} />
            <Pressable onPress={() => !demoLocked('Pinning notes') && updateNote(note.id, { pinned: !note.pinned })} accessibilityLabel={note.pinned ? 'Unpin note' : 'Pin note'}
              style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={note.pinned ? 'pin' : 'pin-outline'} size={18} color={note.pinned ? colors.warningDark : colors.text} />
            </Pressable>
            <Pressable accessibilityLabel="Delete note"
              onPress={() => !demoLocked('Deleting notes') && confirm('Delete this note?', `"${note.title}" will be removed.`, () => { deleteNote(note.id); setSelectedId(undefined); })}
              style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </Pressable>
          </View>

          {/* Formatting toolbar (edit mode) */}
          {mode === 'edit' && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 8, paddingVertical: 4,
              borderBottomWidth: 1, borderColor: colors.border }}>
              {TOOLS.map(t => (
                <Pressable key={t.label} onPress={() => applyTool(t)} accessibilityLabel={t.label}
                  style={{ width: 38, height: 36, borderRadius: 6, alignItems: 'center', justifyContent: 'center' }}>
                  {t.icon ? <Ionicons name={t.icon} size={18} color={colors.text} />
                    : <Text style={{ fontSize: 15, fontWeight: t.text === 'B' ? '800' : '600', fontStyle: t.text === 'I' ? 'italic' : 'normal' }}>{t.text}</Text>}
                </Pressable>
              ))}
              <View style={{ flex: 1 }} />
              <Text style={{ fontSize: 11, color: colors.primaryDark, fontWeight: '600', paddingRight: 4 }}>Auto-saved</Text>
            </View>
          )}

          <View style={{ padding: 14, gap: 10 }}>
            {mode === 'edit' ? (
              <TextInput value={note.title} onChangeText={v => updateNote(note.id, { title: v })} placeholder="Title"
                style={{ fontSize: 18, fontWeight: '700', color: colors.text, padding: 0 }} />
            ) : (
              <Text style={{ fontSize: 18, fontWeight: '700' }}>{note.title || 'Untitled note'}</Text>
            )}

            {/* Tags + linked bill */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              {linkedBill && (
                <Pressable onPress={() => router.push(`/bill/${linkedBill.id}`)}
                  style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, backgroundColor: colors.infoTint }}>
                  <Text style={{ fontSize: 11, fontWeight: '600', color: colors.infoDark }}>🔗 {linkedBill.billNo}</Text>
                </Pressable>
              )}
              {mode === 'preview' && note.tags.map(t => (
                <Text key={t} style={{ fontSize: 11, fontWeight: '600', color: colors.neutralDark, overflow: 'hidden',
                  backgroundColor: colors.neutralTint, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 }}>#{t}</Text>
              ))}
              {mode === 'edit' && (
                <Pressable onPress={() => setLinking(l => !l)}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: colors.primaryDark }}>{linkedBill ? 'Change bill' : '+ Link a bill'}</Text>
                </Pressable>
              )}
            </View>

            {mode === 'edit' && linking && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <Chip label="No bill" active={!note.billId} onPress={() => { updateNote(note.id, { billId: undefined }); setLinking(false); }} />
                {bills.slice(0, 15).map(b => (
                  <Chip key={b.id} label={`${b.billNo} · ${b.contactName}`} active={note.billId === b.id}
                    onPress={() => { updateNote(note.id, { billId: b.id }); setLinking(false); }} />
                ))}
              </ScrollView>
            )}

            {mode === 'edit' && (
              <TextInput value={note.tags.join(', ')} placeholder="Tags, comma separated (e.g. gst, suppliers)"
                placeholderTextColor={colors.textMuted}
                onChangeText={v => updateNote(note.id, { tags: v.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean) })}
                style={{ fontSize: 12, color: colors.text, borderBottomWidth: 1, borderColor: colors.border, paddingVertical: 6 }} />
            )}

            {/* Body */}
            {mode === 'edit' ? (
              <TextInput multiline value={note.body} placeholder={'Write something…\n\n# Heading\n- bullet point\n**bold** and _italic_'}
                placeholderTextColor={colors.textMuted}
                onChangeText={v => updateNote(note.id, { body: v })}
                onSelectionChange={e => setSel(e.nativeEvent.selection)}
                onContentSizeChange={e => setHeight(Math.max(140, e.nativeEvent.contentSize.height))}
                autoFocus={!note.body}
                style={{ height, fontSize: 14, lineHeight: 21, color: colors.text, textAlignVertical: 'top', padding: 0 }} />
            ) : (
              <Pressable onPress={() => !demoLocked('Editing notes') && setMode('edit')}><Markdown text={note.body} /></Pressable>
            )}

            {/* Checklist */}
            {(checklist.length > 0 || mode === 'edit') && (
              <View style={{ gap: 2, marginTop: 4 }}>
                <Text style={{ fontSize: 14, fontWeight: '700' }}>
                  Checklist{checklist.length ? ` · ${done} of ${checklist.length} done` : ''}
                </Text>
                {checklist.map((c, i) => (
                  <View key={`${i}-${c.text}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Pressable onPress={() => toggleChecklistItem(note.id, i)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
                      <Ionicons name={c.done ? 'checkbox' : 'square-outline'} size={20} color={c.done ? colors.primary : colors.textMuted} />
                      <Text style={{ fontSize: 13, flex: 1, color: c.done ? colors.textMuted : colors.text,
                        textDecorationLine: c.done ? 'line-through' : 'none' }}>{c.text}</Text>
                    </Pressable>
                    {mode === 'edit' && (
                      <Pressable onPress={() => removeChecklistItem(note.id, i)} accessibilityLabel="Remove item" hitSlop={8}>
                        <Ionicons name="close" size={16} color={colors.textMuted} />
                      </Pressable>
                    )}
                  </View>
                ))}
                {mode === 'edit' && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Ionicons name="add" size={20} color={colors.textMuted} />
                    <TextInput value={newItem} onChangeText={setNewItem} onSubmitEditing={addItem} placeholder="Add checklist item"
                      placeholderTextColor={colors.textMuted} returnKeyType="done" blurOnSubmit={false}
                      style={{ flex: 1, minWidth: 0, fontSize: 13, paddingVertical: 6, color: colors.text }} />
                    {newItem.trim() ? (
                      <Pressable onPress={addItem}><Text style={{ color: colors.primaryDark, fontWeight: '700' }}>Add</Text></Pressable>
                    ) : null}
                  </View>
                )}
              </View>
            )}

            <Text style={{ fontSize: 11, color: colors.textMuted }}>Edited {shortDate(note.updatedAt)} · saved on this phone</Text>
          </View>
        </Card>
      )}
    </ScrollView>
  );
}
