import { Platform, Share } from 'react-native';
import { BackupFile } from '@/store/useAppStore';

/**
 * Data lives only on this phone, so a backup = one JSON text.
 * Phone: opens the share sheet (send to yourself on WhatsApp / email / Drive).
 * Web: downloads a .json file.
 */
export async function exportBackup(data: BackupFile) {
  const json = JSON.stringify(data, null, 2);
  const name = `gramconnect-bills-backup-${data.exportedAt.slice(0, 10)}.json`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  await Share.share({ title: name, message: json });
}

/** Parse pasted backup text. Throws a readable error if it's not valid JSON. */
export function parseBackup(text: string): unknown {
  try {
    return JSON.parse(text.trim());
  } catch {
    throw new Error('That text is not valid backup data. Paste the full backup exactly as it was exported.');
  }
}
