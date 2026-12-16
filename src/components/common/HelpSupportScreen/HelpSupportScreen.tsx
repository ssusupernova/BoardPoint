import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { HelpTopicAccordion } from '@/components/common/HelpTopicAccordion/HelpTopicAccordion';
import { PageHeader } from '@/components/common/PageHeader/PageHeader';
import { ScreenContainer } from '@/components/common/ScreenContainer/ScreenContainer';
import { GlassSearchBar } from '@/components/glass';
import { OutlineButton } from '@/components/ui/OutlineButton/OutlineButton';
import { LANDLORD_HELP_MANUAL, RENTER_HELP_MANUAL } from '@/data/helpManual';
import { colors } from '@/theme';
import { styles } from './HelpSupportScreen.styles';

type Props = {
  role: 'renter' | 'landlord';
  onBack: () => void;
};

/**
 * Shared interactive Help & Support user manual configured by account role.
 */
export function HelpSupportScreen({ role, onBack }: Props) {
  const router = useRouter();
  const manual = role === 'landlord' ? LANDLORD_HELP_MANUAL : RENTER_HELP_MANUAL;

  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(
    manual.topics[0]?.id ?? null,
  );

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return manual.topics;
    return manual.topics.filter((topic) => {
      const haystack = [
        topic.title,
        topic.summary,
        ...topic.steps,
        topic.note ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [manual.topics, query]);

  const guideTopics = useMemo(
    () => filteredTopics.filter((topic) => topic.category === 'guide'),
    [filteredTopics],
  );
  const troubleshootingTopics = useMemo(
    () => filteredTopics.filter((topic) => topic.category === 'troubleshooting'),
    [filteredTopics],
  );

  const toggleTopic = (id: string) => {
    setExpandedId((current) => (current === id ? null : id));
  };

  return (
    <ScreenContainer>
      <PageHeader
        title="Help & Support"
        subtitle="Step-by-step BoardPoint user manual"
        onBack={onBack}
      />

      <View style={styles.introCard}>
        <View style={styles.introBadge}>
          <Ionicons name="book-outline" size={14} color={colors.primary} />
          <Text style={styles.introBadgeText}>User Guide</Text>
        </View>
        <Text style={styles.introTitle}>{manual.introTitle}</Text>
        <Text style={styles.introBody}>{manual.introBody}</Text>
      </View>

      <View style={styles.searchWrap}>
        <GlassSearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search help topics or issues..."
          accessibilityLabel="Search help topics or issues"
        />
      </View>

      {filteredTopics.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="search-outline" size={26} color={colors.primary} />
          <Text style={styles.emptyTitle}>No matching help topics</Text>
          <Text style={styles.emptyBody}>
            Try another keyword or clear your search to browse the full manual.
          </Text>
          <OutlineButton
            label="Clear search"
            icon="close-circle-outline"
            onPress={() => setQuery('')}
          />
        </View>
      ) : (
        <>
          {guideTopics.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>User Manual</Text>
              {guideTopics.map((topic) => (
                <HelpTopicAccordion
                  key={topic.id}
                  topic={topic}
                  expanded={expandedId === topic.id}
                  onToggle={() => toggleTopic(topic.id)}
                  onPressAction={
                    topic.action
                      ? () => router.push(topic.action!.route)
                      : undefined
                  }
                />
              ))}
            </View>
          ) : null}

          {troubleshootingTopics.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Troubleshooting Guide</Text>
              {troubleshootingTopics.map((topic) => (
                <HelpTopicAccordion
                  key={topic.id}
                  topic={topic}
                  expanded={expandedId === topic.id}
                  onToggle={() => toggleTopic(topic.id)}
                  onPressAction={
                    topic.action
                      ? () => router.push(topic.action!.route)
                      : undefined
                  }
                />
              ))}
            </View>
          ) : null}
        </>
      )}

      <View style={styles.stillCard}>
        <Text style={styles.stillHeading}>Still Need Help?</Text>
        {manual.stillNeedHelp.map((item) => (
          <View key={item.title} style={styles.stillBlock}>
            <Text style={styles.stillTitle}>{item.title}</Text>
            <Text style={styles.stillBody}>{item.body}</Text>
          </View>
        ))}
      </View>
    </ScreenContainer>
  );
}
