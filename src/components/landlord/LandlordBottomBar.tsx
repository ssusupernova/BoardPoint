import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { router, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { routes } from '@/routes';
import { colors } from '@/theme';
import { styles } from './LandlordBottomBar.styles';

export type LandlordTab = 'home' | 'properties' | 'tenants' | 'finances' | 'profile';
type TabConfig = { key: LandlordTab; label: string; icon: ComponentProps<typeof Ionicons>['name']; route: Href; };
const TABS: TabConfig[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', route: routes.landlordDashboard as Href },
  { key: 'properties', label: 'Properties', icon: 'business-outline', route: routes.landlordProperties as Href },
  { key: 'tenants', label: 'Tenants', icon: 'people-outline', route: routes.landlordTenants as Href },
  { key: 'finances', label: 'Finances', icon: 'wallet-outline', route: routes.landlordBills as Href },
  { key: 'profile', label: 'Profile', icon: 'person-outline', route: routes.landlordProfile as Href },
];
const INDICATOR_SIZE = 40;
const ANIMATION_MS = 220;
type Props = { active: LandlordTab | 'overview' | 'maintenance' | 'leases' };
type Layout = { x: number; y: number; w: number; h: number };
type RNLayout = { x: number; y: number; width: number; height: number };
function normalizeTab(active: Props['active']): LandlordTab {
  if (active === 'overview' || active === 'maintenance') return 'home';
  if (active === 'leases') return 'tenants';
  return active;
}

export function LandlordBottomBar({ active }: Props) {
  const insets = useSafeAreaInsets();
  const [hovered, setHovered] = useState<number | null>(null);
  const itemLayouts = useRef<(Layout | null)[]>(Array(TABS.length).fill(null));
  const slotLayouts = useRef<(Layout | null)[]>(Array(TABS.length).fill(null));
  const [centers, setCenters] = useState<({ x: number; y: number } | null)[]>(Array(TABS.length).fill(null));
  const translateX = useMemo(() => new Animated.Value(0), []);
  const translateY = useMemo(() => new Animated.Value(0), []);
  const animRef = useRef<Animated.CompositeAnimation | null>(null);
  const hasPositioned = useRef(false);
  const resolved = normalizeTab(active);
  const activeIndex = Math.max(0, TABS.findIndex((tab) => tab.key === resolved));
  const displayIndex = hovered ?? activeIndex;
  const center = centers[displayIndex] ?? null;

  useEffect(() => {
    if (!center) return;
    const targetX = center.x - INDICATOR_SIZE / 2;
    const targetY = center.y - INDICATOR_SIZE / 2;
    animRef.current?.stop();
    if (Platform.OS === 'web' || !hasPositioned.current) { translateX.setValue(targetX); translateY.setValue(targetY); hasPositioned.current = true; return; }
    const anim = Animated.parallel([
      Animated.timing(translateX, { toValue: targetX, duration: ANIMATION_MS, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: targetY, duration: ANIMATION_MS, useNativeDriver: true }),
    ]);
    animRef.current = anim;
    anim.start(({ finished }) => { if (finished) animRef.current = null; });
  }, [center, translateX, translateY]);

  const updateCenter = (index: number) => {
    const item = itemLayouts.current[index];
    const slot = slotLayouts.current[index];
    if (!item || !slot) return;
    const next = { x: item.x + slot.x + slot.w / 2, y: item.y + slot.y + slot.h / 2 };
    setCenters((prev) => { const cur = prev[index]; if (cur && Math.abs(cur.x - next.x) < 0.5 && Math.abs(cur.y - next.y) < 0.5) return prev; const copy = [...prev]; copy[index] = next; return copy; });
  };
  const onItemLayout = (index: number, layout: RNLayout) => { itemLayouts.current[index] = { x: layout.x, y: layout.y, w: layout.width, h: layout.height }; updateCenter(index); };
  const onSlotLayout = (index: number, layout: RNLayout) => { slotLayouts.current[index] = { x: layout.x, y: layout.y, w: layout.width, h: layout.height }; updateCenter(index); };

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.capsule}>
        {Platform.OS !== 'web' ? (<BlurView intensity={36} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />) : null}
        {center ? (<Animated.View pointerEvents="none" style={[styles.indicator, { width: INDICATOR_SIZE, height: INDICATOR_SIZE, borderRadius: INDICATOR_SIZE / 2, transform: [{ translateX }, { translateY }] }]} />) : null}
        {TABS.map((tab, index) => {
          const isActive = index === displayIndex;
          return (
            <Pressable key={tab.key} onLayout={(e) => onItemLayout(index, e.nativeEvent.layout)} onPress={() => { if (tab.key !== resolved) router.replace(tab.route); }} onHoverIn={Platform.OS === 'web' && tab.key !== resolved ? () => setHovered(index) : undefined} onHoverOut={Platform.OS === 'web' ? () => setHovered(null) : undefined} accessibilityRole="tab" accessibilityState={{ selected: tab.key === resolved }} accessibilityLabel={tab.label} style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}>
              <View style={styles.iconSlot} onLayout={(e) => onSlotLayout(index, e.nativeEvent.layout)}>
                <Ionicons name={tab.icon} size={20} color={isActive ? colors.primary : 'rgba(255, 253, 249, 0.82)'} />
              </View>
              <Text style={[styles.label, isActive && styles.labelActive]} numberOfLines={1}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
