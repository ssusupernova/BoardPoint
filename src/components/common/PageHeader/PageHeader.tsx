import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { GlassIconButton } from '@/components/glass';
import { styles } from './PageHeader.styles';

type Props = {
  title: string;
  subtitle?: string;
  /** When provided, a circular frosted glass back button renders before the title. */
  onBack?: () => void;
  trailing?: ReactNode;
  centered?: boolean;
};

/** Page title row used by renter sub-pages, with optional circular glass back button. */
export function PageHeader({ title, subtitle, onBack, trailing, centered = false }: Props) {
  return (
    <View style={styles.container}>
      {onBack ? (
        <GlassIconButton
          icon="chevron-back"
          onPress={onBack}
          accessibilityLabel="Go back"
          size={44}
          iconSize={20}
        />
      ) : centered ? (
        <View style={styles.spacer} />
      ) : null}

      <View style={[styles.copy, centered && styles.copyCentered]}>
        <Text style={[styles.title, centered && styles.titleCentered]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, centered && styles.titleCentered]}>{subtitle}</Text>
        ) : null}
      </View>

      {trailing ? (
        <View style={styles.trailing}>{trailing}</View>
      ) : centered ? (
        <View style={styles.spacer} />
      ) : null}
    </View>
  );
}
