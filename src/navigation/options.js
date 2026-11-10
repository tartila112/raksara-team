// Gaya bersama untuk semua navigator: tema warna/font, header stack, dan header tab. Pemilik: PJ-1.
// Ubah tampilan header di sini saja, jangan di tiap navigator.
import { DefaultTheme } from '@react-navigation/native';
import ProfileButton from '../components/ProfileButton';
import TabBar from '../components/TabBar';
import { colors, fonts, fontSize, spacing } from '../theme';
import { ROUTES } from './routes';

// Tema NavigationContainer: latar lavender lembut dan font Nunito untuk teks bawaan navigasi.
const navFont = (fontFamily) => ({ fontFamily, fontWeight: 'normal' });
export const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.canvas,
    card: colors.canvas,
    text: colors.text,
    border: colors.border,
    notification: colors.pink,
  },
  fonts: {
    regular: navFont(fonts.regular),
    medium: navFont(fonts.semibold),
    bold: navFont(fonts.bold),
    heavy: navFont(fonts.extrabold),
  },
};

// Layar di atas tab (Buat Tugas, Rekap, Profil, ...): judul di tengah, tombol kembali ungu.
export const stackScreenOptions = {
  headerStyle: { backgroundColor: colors.canvas },
  headerShadowVisible: false,
  headerTintColor: colors.primaryDark,
  headerTitleAlign: 'center',
  headerTitleStyle: { fontFamily: fonts.extrabold, fontSize: fontSize.subtitle, color: colors.text },
  headerBackButtonDisplayMode: 'minimal',
  contentStyle: { backgroundColor: colors.canvas },
};

// Tab Beranda punya sapaan & tombol profil sendiri (HomeHero), jadi header bawaannya disembunyikan.
const HOME_ROUTES = [ROUTES.DASHBOARD_SISWA, ROUTES.DASHBOARD_GURU, ROUTES.BERANDA_ADMIN];

// Tab utama: judul besar di kiri, tombol profil di kanan, tab bar melayang di bawah.
export const tabNavigatorProps = {
  tabBar: (props) => <TabBar {...props} />,
  screenOptions: ({ route }) => ({
    headerShown: !HOME_ROUTES.includes(route.name),
    headerStyle: { backgroundColor: colors.canvas },
    headerShadowVisible: false,
    headerTitleAlign: 'left',
    headerTitleStyle: { fontFamily: fonts.black, fontSize: fontSize.title + 1, color: colors.text },
    headerRight: () => <ProfileButton />,
    headerRightContainerStyle: { paddingRight: spacing.md },
    sceneStyle: { backgroundColor: colors.canvas },
  }),
};