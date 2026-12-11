import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useAuth} from '../contexts/AuthContext';
import {useNotifications} from '../contexts/NotificationContext';
import {usePermissions} from '../contexts/AccessContext';
import {useClient} from '../contexts/ClientContext';
import ThemeToggle from '../components/ThemeToggle';
import FlotyWordmark from '../components/FlotyWordmark';
import {Avatar, Banner, EmptyState, confirm, useUi} from '../components/ui';
import {HeaderButton} from '../navigation/HeaderButton';
import {
  HeaderProvider,
  NavigationProvider,
  Route,
  RouteKeyProvider,
  useHeaderActions,
  useNavigation,
} from '../navigation/NavigationContext';
import {ROUTES} from '../navigation/routes';
import type {RouteName} from '../navigation/types';
import {HOME_ROUTE, TRACKING_ROUTE, MenuItem, audienceFor, buildMenu, canOpenRoute} from '../navigation/menu';
import {standardRoleLabel} from '../access/standard-roles';

const DRAWER_WIDTH = Math.min(304, Dimensions.get('window').width * 0.84);
/** Height of the bottom tab bar above the system navigation area. */
const TAB_BAR_HEIGHT = 62;

/** Signed-in app: header, navigation drawer, screen stack and bottom tab bar. */
const HomeScreen: React.FC = () => {
  const {user} = useAuth();
  const audience = audienceFor(user);
  return (
    <NavigationProvider homeRoute={HOME_ROUTE[audience]}>
      <HeaderProvider>
        <Shell />
      </HeaderProvider>
    </NavigationProvider>
  );
};

function Shell() {
  const ui = useUi();
  const insets = useSafeAreaInsets();
  const {user, logout} = useAuth();
  const {access, allows} = usePermissions();
  const {client, isFeatureEnabled, error: clientError, refreshClient} = useClient();
  const {requestPermission} = useNotifications();
  const nav = useNavigation();
  const header = useHeaderActions();
  const audience = audienceFor(user);
  const homeRoute = HOME_ROUTE[audience];
  const trackingRoute = TRACKING_ROUTE[audience];

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const gate = useMemo(
    () => ({allows, isFeatureEnabled, clientLoaded: !!client}),
    [allows, client, isFeatureEnabled],
  );
  const menu = useMemo(() => buildMenu(audience, gate), [audience, gate]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Ask for notification permission shortly after landing (existing behaviour).
  useEffect(() => {
    const timer = setTimeout(() => {
      requestPermission().catch(() => undefined);
    }, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = nav.current;
  const definition = ROUTES[current.name];
  const rightAction = header.rightFor(current.key);

  const openTopLevel = (route: RouteName) => {
    setDrawerOpen(false);
    if (nav.stack.length === 1 && current.name === route) return;
    // Menu and tab destinations are all parameterless top-level screens.
    (nav.reset as (name: RouteName) => void)(route);
  };

  const handleLogout = async () => {
    setDrawerOpen(false);
    const ok = await confirm({title: 'Sign out?', message: 'You will need to sign in again to use Floty.', confirmLabel: 'Sign out', destructive: true});
    if (ok) logout().catch(() => undefined);
  };

  const roleLabel = access?.source === 'custom' && access.roleName ? access.roleName : standardRoleLabel(user?.role || '');
  const isActive = (route: RouteName) => nav.stack[0]?.name === route;

  const tabs = [
    {route: trackingRoute, label: 'Live Tracking', icon: 'navigate'},
    {route: homeRoute, label: 'Dashboard', icon: 'grid'},
    {route: 'notifications' as RouteName, label: 'Alerts', icon: 'notifications'},
  ].filter(tab => canOpenRoute(tab.route, allows));
  const showTabs = !keyboardVisible && tabs.length > 0;
  const tabBarHeight = TAB_BAR_HEIGHT + insets.bottom;

  return (
    <View style={[styles.root, {backgroundColor: ui.background}]}>
      <StatusBar barStyle={ui.isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />

      {/* Header (web header: light bar, hairline border, ghost buttons) */}
      <View style={[styles.header, {paddingTop: insets.top, backgroundColor: ui.background, borderBottomColor: ui.hairline}]}>
        <View style={styles.headerRow}>
          <HeaderButton
            icon={nav.canGoBack ? 'arrow-back' : 'menu'}
            onPress={nav.canGoBack ? nav.goBack : () => setDrawerOpen(true)}
            accessibilityLabel={nav.canGoBack ? 'Go back' : 'Open menu'}
          />
          <View style={styles.headerContent}>
            <Text style={[styles.headerTitle, {color: ui.text}]} numberOfLines={1} accessibilityRole="header">
              {definition.title}
            </Text>
            {!!definition.subtitle && (
              <Text style={[styles.headerSubtitle, {color: ui.muted}]} numberOfLines={1}>
                {definition.subtitle}
              </Text>
            )}
          </View>
          {rightAction ?? <ThemeToggle size="small" />}
          {!nav.canGoBack && (
            <Pressable
              onPress={() => openTopLevel('profile')}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Your profile"
              style={({pressed}) => [styles.avatarButton, pressed && {opacity: 0.7}]}>
              <Avatar name={user?.name} uri={user?.profileImage} size={32} tone="primary" />
            </Pressable>
          )}
        </View>
      </View>

      {/* Screen stack: lower entries stay mounted (hidden) so going back restores them. */}
      <View style={styles.content}>
        {nav.stack.map((route, index) => (
          <View key={route.key} style={[styles.screen, {bottom: showTabs ? tabBarHeight : 0}, index !== nav.stack.length - 1 && styles.hidden]}>
            <RouteKeyProvider value={route.key}>
              <RouteView route={route} />
            </RouteKeyProvider>
          </View>
        ))}
      </View>

      {/* Bottom tab bar */}
      {showTabs && (
        <View style={[styles.tabBar, {height: tabBarHeight, paddingBottom: insets.bottom, backgroundColor: ui.surface, borderTopColor: ui.hairline}]}>
          {tabs.map(tab => (
            <Tab key={tab.route} {...tab} active={isActive(tab.route)} onPress={() => openTopLevel(tab.route)} />
          ))}
        </View>
      )}

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        userName={user?.name || 'User'}
        userEmail={user?.email || ''}
        profileImage={user?.profileImage}
        roleLabel={roleLabel}
        sections={menu}
        isActive={isActive}
        onSelect={openTopLevel}
        onLogout={handleLogout}
        notice={clientError ? {message: 'Some modules could not be loaded.', onRetry: refreshClient} : undefined}
      />
    </View>
  );
}

/** Renders a route, or a no-access state when the user's permissions don't cover it. */
function RouteView({route}: {route: Route}) {
  const {allows} = usePermissions();
  const definition = ROUTES[route.name] as {render: (params: unknown) => React.ReactElement};
  if (!canOpenRoute(route.name, allows)) {
    return (
      <EmptyState
        icon="lock-closed-outline"
        tone="warning"
        title="You don't have access"
        description="Your role doesn't include this part of Floty. Ask an administrator if you need it."
      />
    );
  }
  return definition.render(route.params);
}

function Tab({label, icon, active, onPress}: {label: string; icon: string; active: boolean; onPress: () => void}) {
  const ui = useUi();
  const color = active ? ui.primaryInk : ui.muted;
  return (
    <Pressable
      onPress={onPress}
      style={styles.tab}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{selected: active}}
      android_ripple={{color: `${ui.primary}14`, borderless: true}}>
      <View style={[styles.tabIndicator, active && {backgroundColor: `${ui.primary}${ui.isDark ? '33' : '14'}`}]}>
        <Ionicons name={active ? icon : `${icon}-outline`} size={21} color={color} />
      </View>
      <Text style={[styles.tabLabel, {color, fontWeight: active ? '700' : '500'}]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  userName: string;
  userEmail: string;
  profileImage?: string;
  roleLabel: string;
  sections: {title?: string; items: MenuItem[]}[];
  isActive: (route: RouteName) => boolean;
  onSelect: (route: RouteName) => void;
  onLogout: () => void;
  notice?: {message: string; onRetry: () => void};
}

/** Side menu (web sidebar: logo, menu search, sections, account row with sign out). */
function Drawer({open, onClose, userName, userEmail, profileImage, roleLabel, sections, isActive, onSelect, onLogout, notice}: DrawerProps) {
  const ui = useUi();
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(open);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setMounted(true);
    Animated.timing(progress, {toValue: open ? 1 : 0, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true}).start(({finished}) => {
      if (finished && !open) {
        setMounted(false);
        setQuery('');
      }
    });
  }, [open, progress]);

  // Registered after the navigator's handler, so the back button closes the drawer first.
  useEffect(() => {
    if (!open) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [open, onClose]);

  const term = query.trim().toLowerCase();
  const visibleSections = useMemo(
    () =>
      term
        ? sections.map(section => ({...section, items: section.items.filter(entry => entry.title.toLowerCase().includes(term))})).filter(section => section.items.length > 0)
        : sections,
    [sections, term],
  );

  if (!mounted) return null;

  const translateX = progress.interpolate({inputRange: [0, 1], outputRange: [-DRAWER_WIDTH, 0]});

  const item = (entry: {title: string; icon: string}, onPress: () => void, active = false) => (
    <Pressable
      key={entry.title}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{selected: active}}
      style={({pressed}) => [
        styles.drawerItem,
        {backgroundColor: active ? `${ui.primary}${ui.isDark ? '2E' : '14'}` : pressed ? ui.subtle : 'transparent'},
      ]}>
      <Ionicons name={active ? entry.icon : `${entry.icon}-outline`} size={19} color={active ? ui.primaryInk : ui.muted} />
      <Text style={[styles.drawerItemText, {color: active ? ui.primaryInk : ui.text, fontWeight: active ? '700' : '500'}]} numberOfLines={1}>
        {entry.title}
      </Text>
    </Pressable>
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={open ? 'auto' : 'none'}>
      <Animated.View style={[styles.backdrop, {opacity: progress}]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close menu" />
      </Animated.View>
      <Animated.View
        style={[
          styles.drawerContainer,
          {width: DRAWER_WIDTH, backgroundColor: ui.surface, borderRightColor: ui.hairline, paddingTop: insets.top, transform: [{translateX}]},
        ]}>
        <View style={[styles.drawerBrand, {borderBottomColor: ui.hairline}]}>
          <FlotyWordmark width={124} height={28} />
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close menu" style={({pressed}) => [styles.drawerClose, pressed && {backgroundColor: ui.subtle}]}>
            <Ionicons name="close" size={20} color={ui.muted} />
          </Pressable>
        </View>
        <View style={styles.drawerSearch}>
          <View style={[styles.menuSearch, {backgroundColor: ui.subtle, borderColor: ui.hairline}]}>
            <Ionicons name="search" size={15} color={ui.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search menu"
              placeholderTextColor={ui.muted}
              style={[styles.menuSearchInput, {color: ui.text}]}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              selectionColor={ui.primary}
              accessibilityLabel="Search menu"
            />
            {!!query && (
              <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={16} color={ui.muted} />
              </Pressable>
            )}
          </View>
        </View>
        <ScrollView style={styles.drawerMenu} contentContainerStyle={styles.drawerMenuContent} keyboardShouldPersistTaps="handled">
          {notice && <Banner message={notice.message} tone="warning" actionLabel="Retry" onAction={notice.onRetry} />}
          {visibleSections.length === 0 && <Text style={[styles.noMatch, {color: ui.muted}]}>Nothing in the menu matches "{query.trim()}".</Text>}
          {visibleSections.map((section, index) => (
            <View key={section.title || `section-${index}`}>
              {!!section.title && <Text style={[styles.sectionLabel, {color: ui.muted}]}>{section.title.toUpperCase()}</Text>}
              {section.items.map(entry => item(entry, () => onSelect(entry.route), isActive(entry.route)))}
            </View>
          ))}
        </ScrollView>
        <View style={[styles.account, {borderTopColor: ui.hairline, paddingBottom: Math.max(insets.bottom, 12)}]}>
          <Pressable
            onPress={() => onSelect('profile')}
            accessibilityRole="button"
            accessibilityLabel="Account settings"
            style={({pressed}) => [styles.accountUser, (pressed || isActive('profile')) && {backgroundColor: ui.subtle}]}>
            <Avatar name={userName} uri={profileImage} size={36} tone="primary" />
            <View style={{flex: 1, minWidth: 0}}>
              <Text style={[styles.accountName, {color: ui.text}]} numberOfLines={1}>
                {userName}
              </Text>
              <Text style={[styles.accountMeta, {color: ui.muted}]} numberOfLines={1}>
                {roleLabel || userEmail}
              </Text>
            </View>
          </Pressable>
          <Pressable
            onPress={onLogout}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            style={({pressed}) => [styles.signOut, pressed && {backgroundColor: ui.tone('danger').bg}]}>
            <Ionicons name="log-out-outline" size={20} color={ui.tone('danger').fg} />
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  header: {borderBottomWidth: StyleSheet.hairlineWidth},
  headerRow: {height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 4},
  headerContent: {flex: 1, marginLeft: 4, marginRight: 4},
  headerTitle: {fontSize: 17, fontWeight: '700', letterSpacing: -0.2},
  headerSubtitle: {fontSize: 12, marginTop: 1},
  avatarButton: {marginLeft: 4, marginRight: 4},
  content: {flex: 1},
  screen: {position: 'absolute', top: 0, left: 0, right: 0},
  hidden: {display: 'none'},
  tabBar: {position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth},
  tab: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingTop: 6},
  tabIndicator: {width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center'},
  tabLabel: {fontSize: 11},
  backdrop: {...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)'},
  drawerContainer: {position: 'absolute', top: 0, bottom: 0, left: 0, borderRightWidth: StyleSheet.hairlineWidth, elevation: 16, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16},
  drawerBrand: {height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18, paddingRight: 10, borderBottomWidth: StyleSheet.hairlineWidth},
  drawerClose: {width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  drawerSearch: {paddingHorizontal: 12, paddingTop: 12, paddingBottom: 4},
  menuSearch: {flexDirection: 'row', alignItems: 'center', gap: 8, height: 38, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10},
  menuSearchInput: {flex: 1, fontSize: 14, paddingVertical: 0},
  drawerMenu: {flex: 1},
  drawerMenuContent: {paddingHorizontal: 12, paddingTop: 4, paddingBottom: 16},
  noMatch: {fontSize: 13, textAlign: 'center', paddingVertical: 20, paddingHorizontal: 12},
  sectionLabel: {fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginTop: 16, marginBottom: 6, marginHorizontal: 12},
  drawerItem: {flexDirection: 'row', alignItems: 'center', gap: 12, height: 44, paddingHorizontal: 12, borderRadius: 10, marginBottom: 2},
  drawerItemText: {flex: 1, fontSize: 15},
  account: {flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth},
  accountUser: {flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 6, borderRadius: 12},
  accountName: {fontSize: 14, fontWeight: '700'},
  accountMeta: {fontSize: 12, marginTop: 1},
  signOut: {width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
});

export default HomeScreen;
