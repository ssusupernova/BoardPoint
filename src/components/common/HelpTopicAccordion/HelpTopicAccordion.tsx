import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import type { HelpTopic } from '@/data/helpManual';
import { colors } from '@/theme';
import { styles } from './HelpTopicAccordion.styles';

type Props = {
  topic: HelpTopic;
  expanded: boolean;
  onToggle: () => void;
  onPressAction?: () => void;
};

/**
 * Expandable user-manual accordion card with numbered steps, optional note,
 * and optional contextual navigation action.
 */
export function HelpTopicAccordion({
  topic,
  expanded,
  onToggle,
  onPressAction,
}: Props) {
  return (
    <View style={styles.card}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${topic.title}. ${topic.summary}`}
        style={({ pressed }) => [styles.header, pressed && styles.headerPressed]}
      >
        <View style={styles.iconCircle}>
          <Ionicons name={topic.icon} size={19} color={colors.primary} />
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>{topic.title}</Text>
          <Text style={styles.summary}>{topic.summary}</Text>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textSecondary}
        />
      </Pressable>

      {expanded ? (
        <View style={styles.body}>
          <View style={styles.stepsList}>
            {topic.steps.map((step, index) => (
              <View key={`${topic.id}-step-${index}`} style={styles.stepRow}>
                <View style={styles.stepNumCircle}>
                  <Text style={styles.stepNumText}>{index + 1}</Text>
                </View>
                <Text style={styles.stepText}>{step}</Text>
              </View>
            ))}
          </View>

          {topic.note ? (
            <View style={styles.noteBox}>
              <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
              <Text style={styles.noteText}>{topic.note}</Text>
            </View>
          ) : null}

          {topic.action && onPressAction ? (
            <View style={styles.actionWrap}>
              <OutlineButton
                label={topic.action.label}
                icon={topic.action.icon}
                onPress={onPressAction}
              />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
