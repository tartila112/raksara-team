// Tab bar bawah: pil putih melayang, tab aktif ditandai bulatan gradasi yang memantul. Pemilik: PJ-1.
// Dipasang lewat <Tab.Navigator tabBar={(props) => <TabBar {...props} />}>.
// Ikon diambil dari TAB_ICONS sesuai nama rute; label dari options.tabBarLabel atau options.title.
import { useEffect, useState } from 'react';
import { Animated, Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ROUTES } from '../navigation/routes';
import { colors, fonts, gradients, radius, shadow, spacing } from '../theme';

// Nama ikon Ionicons per tab. Versi "-outline" dipakai saat tab tidak aktif.
const TAB_ICONS = {
  [ROUTES.DASHBOARD_SISWA]: 'home',
  [ROUTES.DASHBOARD_GURU]: 'home',
  [ROUTES.BERANDA_ADMIN]: 'home',
  [ROUTES.DAFTAR_MATERI]: 'book',
  [ROUTES.KELOLA_MATERI]: 'book',
  [ROUTES.PUSTAKA]: 'library',
  [ROUTES.KELOLA_PUSTAKA]: 'albums',
  [ROUTES.DAFTAR_TUGAS]: 'document-text',
  [ROUTES.PILIH_TUGAS_PENILAIAN]: 'document-text',
  [ROUTES.PROGRES]: 'stats-chart',
  [ROUTES.KELOLA_KELAS]: 'people',
  [ROUTES.PRESENSI]: 'calendar',
};

// Android: sembunyikan tab bar saat keyboard terbuka, supaya tidak menutupi input.
function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const show = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

function TabItem({ label, icon, focused, onPress, onLongPress }) {
  const [focus] = useState(() => new Animated.Value(focused ? 1 : 0));

  useEffect(() => {
    Animated.spring(focus, { toValue: focused ? 1 : 0, friction: 6, tension: 90, useNativeDriver: true }).start();
  }, [focused, focus]);

  const bubbleStyle = {
    opacity: focus,
    transform: [{ scale: focus.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }],
  };
  const iconStyle = {
    transform: [{ translateY: focus.interpolate({ inputRange: [0, 1], outputRange: [0, -2] }) }],
  };

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={styles.item}
    >
      <View style={styles.iconWrap}>
        <Animated.View style={[StyleSheet.absoluteFill, bubbleStyle]}>
          <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.bubble} />
        </Animated.View>
        <Animated.View style={iconStyle}>
          <Ionicons
            name={focused ? icon : `${icon}-outline`}
            size={20}
            color={focused ? colors.white : colors.textMuted}
          />
        </Animated.View>
      </View>
      <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function TabBar({ state, descriptors, navigation, insets }) {
  const keyboardVisible = useKeyboardVisible();
  if (keyboardVisible) return null;

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel ?? options.title ?? route.name;
          const focused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              Haptics.selectionAsync().catch(() => {});
              navigation.navigate(route.name, route.params);
            }
          };
          const onLongPress = () => navigation.emit({ type: 'tabLongPress', target: route.key });

          return (
            <TabItem
              key={route.key}
              label={label}
              icon={TAB_ICONS[route.name] ?? 'ellipse'}
              focused={focused}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { backgroundColor: colors.canvas, paddingHorizontal: spacing.md, paddingTop: spacing.xs },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: '#F1ECFB',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    ...shadow.strong,
    shadowOpacity: 0.14,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  iconWrap: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  bubble: { flex: 1, borderRadius: radius.pill },
  label: { fontFamily: fonts.bold, fontSize: 11, color: colors.textMuted, marginTop: 2 },
  labelActive: { fontFamily: fonts.extrabold, color: colors.primaryDark },
});