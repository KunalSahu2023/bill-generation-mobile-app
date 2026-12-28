import { Text } from '@/components/Themed';
import { useLayout } from '@/hooks/useLayout';
import { useColors } from '@/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs, router } from 'expo-router';
import { ColorValue, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type IconName = keyof typeof Ionicons.glyphMap;

// Width of the left sidebar on desktop web.
const SIDEBAR = 220;

// Tab bar passes color as ColorValue; Ionicons wants a string.
const icon = (name: IconName) =>
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };

export default function TabLayout() {
  const colors = useColors();
  // Android draws apps edge-to-edge, so the system navigation bar sits ON TOP of the app.
  // A fixed height hid the tabs behind it — add the bottom inset instead.
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 8);
  // Desktop web: tabs become a left sidebar and pages get side margins.
  const { isDesktop, gutter } = useLayout();

  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.textMuted,
      headerShadowVisible: false,
      tabBarPosition: isDesktop ? 'left' : 'bottom',
      tabBarVariant: isDesktop ? 'material' : 'uikit',
      tabBarLabelPosition: isDesktop ? 'beside-icon' : 'below-icon',
      tabBarStyle: isDesktop
        ? { width: SIDEBAR, paddingTop: 16 }
        : { height: 60 + bottom, paddingBottom: bottom, paddingTop: 6 },
      tabBarLabelStyle: { fontSize: isDesktop ? 14 : 11, fontWeight: '600' },
      // Keep page content ≤ 1000px wide on big screens
      sceneStyle: isDesktop ? { paddingHorizontal: gutter(1000, SIDEBAR) } : undefined,
    }}>
      <Tabs.Screen name="index" options={{ title: 'Home', headerShown: false, tabBarIcon: icon('grid-outline') }} />
      <Tabs.Screen name="bills" options={{ title: 'Bills', tabBarIcon: icon('receipt-outline') }} />
      <Tabs.Screen name="add" options={{
        title: '',
        tabBarButton: () => isDesktop ? (
          <Pressable onPress={() => router.push('/bill/new')} accessibilityLabel="Create bill"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginVertical: 8,
              paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.primary }}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '700' }}>New bill</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => router.push('/bill/new')} accessibilityLabel="Create bill"
            style={{ top: -14, alignSelf: 'center', width: 56, height: 56, borderRadius: 28,
              backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
              shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 4 }}>
            <Ionicons name="add" size={30} color="#fff" />
          </Pressable>
        ),
      }} />
      <Tabs.Screen name="reminders" options={{ title: 'Reminders', tabBarIcon: icon('notifications-outline') }} />
      <Tabs.Screen name="notes" options={{ title: 'Notes', tabBarIcon: icon('document-text-outline') }} />
    </Tabs>
  );
}
