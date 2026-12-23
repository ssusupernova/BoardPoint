import { useEffect, useMemo, useState, type ComponentProps } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { router, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { CAPSULE_HEIGHT, styles, tabOffset } from './FloatingBottomNavigation.styles';

export type NavTab<K extends string> = {
  key: K;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  route: Href;
  badgeCount?: number;
};

type Props<K extends string> = {
  landlord?: boolean;
  tabs: readonly NavTab<K>[];
  active: K;
};

export function FloatingBottomNavigation<K extends string>({ tabs, active, landlord }: Props<K>) {
  const insets = useSafeAreaInsets();
  const index = Math.max(0, tabs.findIndex(tab => tab.key === active));
  const [position] = useState(() => new Animated.Value(index));
  const [width, setWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  // Animate in tab units so rotating/resizing changes only the scale, never
  // the destination. The measured row excludes the capsule padding and border.
  const step = width / tabs.length;
  const translateX = useMemo(() => Animated.multiply(position, step), [position, step]);

  useEffect(() => {
    let subscribed = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (subscribed) setReduceMotion(value);
    });
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { subscribed = false; listener.remove(); };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      position.setValue(index);
      return;
    }
    const slide = Animated.timing(position, {
      toValue: index,
      duration: 260,
      easing: Easing.bezier(0.22, 0.8, 0.3, 1),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    slide.start();
    return () => slide.stop();
  }, [index, position, reduceMotion]);

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, {
      paddingBottom: tabOffset(insets.bottom),
      paddingHorizontal: Math.max(16, insets.left, insets.right),
    }]}>
      <View style={[styles.capsule, landlord && { backgroundColor: colors.primary }]}>
        {!landlord && Platform.OS === 'ios' && (
          <BlurView intensity={36} tint="dark" style={[StyleSheet.absoluteFill, { borderRadius: CAPSULE_HEIGHT / 2, overflow: 'hidden' }]} />
        )}
        <View style={styles.track} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 && (
            <Animated.View pointerEvents="none" style={[styles.indicatorSlot, { width: step, transform: [{ translateX }] }]}>
              <View testID="active-tab-indicator" style={styles.indicator} />
            </Animated.View>
          )}
          {tabs.map((tab, i) => {
            const selected = i === index;
            const count = tab.badgeCount ?? 0;
            return (
              <Pressable key={tab.key} accessibilityRole="tab" accessibilityState={{ selected }}
                accessibilityLabel={count > 0 ? `${tab.label}, ${count} unread` : tab.label}
                onPress={() => { if (!selected) router.replace(tab.route); }}
                style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}>
                <View style={styles.iconSlot} testID={`tab-icon-${tab.key}`}>
                  <Ionicons name={tab.icon} size={21} allowFontScaling={false} style={styles.icon}
                    color={selected ? colors.primary : colors.ivory} />
                  {count > 0 && <View style={styles.badge}>
                    <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
                  </View>}
                </View>
                <Text style={[styles.label, selected && styles.labelActive, landlord && { color: colors.ivory },
                  step < 64 && styles.compactLabel]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} maxFontSizeMultiplier={1.1}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
