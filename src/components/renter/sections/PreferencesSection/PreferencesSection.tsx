import type { ComponentProps } from 'react';
import { View } from 'react-native';
import type Ionicons from '@expo/vector-icons/Ionicons';
import { FrostedCard } from '@/components/renter/FrostedCard/FrostedCard';
import { PreferenceToggleRow } from '@/components/renter/PreferenceToggleRow/PreferenceToggleRow';
import { SectionHeader } from '@/components/renter/SectionHeader/SectionHeader';
import {
  AMENITY_OPTIONS,
  HOUSE_RULE_OPTIONS,
  NICE_TO_HAVE_OPTIONS,
  type ChecklistForm,
} from '@/services/checklist';
import { styles } from './PreferencesSection.styles';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const OPTION_ICONS: Record<string, IoniconName> = {
  wifi: 'wifi-outline',
  bathroom: 'sparkles-outline',
  aircon: 'snow-outline',
  kitchen: 'restaurant-outline',
  water: 'water-outline',
  electricity: 'flash-outline',
  furnished: 'bed-outline',
  laundry: 'shirt-outline',
  'no-curfew': 'time-outline',
  'non-smoking': 'ban-outline',
  visitors: 'people-outline',
  pets: 'paw-outline',
};

type Props = {
  form: ChecklistForm;
  onPatch: (patch: Partial<ChecklistForm>) => void;
};

type ListKey = 'mustHave' | 'nice' | 'rules';

function PreferenceGroup({
  options,
  selectedIds,
  onChange,
}: {
  options: { id: string; label: string }[];
  selectedIds: string[];
  onChange: (id: string, selected: boolean) => void;
}) {
  return (
    <FrostedCard>
      {options.map((option, index) => (
        <PreferenceToggleRow
          key={option.id}
          icon={OPTION_ICONS[option.id] ?? 'ellipse-outline'}
          label={option.label}
          checked={selectedIds.includes(option.id)}
          onValueChange={(nextValue) => onChange(option.id, nextValue)}
          showDivider={index < options.length - 1}
        />
      ))}
    </FrostedCard>
  );
}

export function PreferencesSection({ form, onPatch }: Props) {
  const setSelected = (key: ListKey, id: string, selected: boolean) => {
    const current = form[key];
    const exists = current.includes(id);
    if (selected === exists) return;
    onPatch({
      [key]: selected ? [...current, id] : current.filter((item) => item !== id),
    } as Partial<ChecklistForm>);
  };

  return (
    <View>
      <SectionHeader
        title="Must-have amenities"
        helper="Selected items are required. Choose only essentials."
        tag="Non-negotiable"
      />
      <PreferenceGroup
        options={AMENITY_OPTIONS}
        selectedIds={form.mustHave}
        onChange={(id, selected) => setSelected('mustHave', id, selected)}
      />

      <View style={styles.groupSpacing}>
        <SectionHeader
          title="Nice-to-haves"
          helper="Boosts a room’s rank when it has these."
        />
        <PreferenceGroup
          options={NICE_TO_HAVE_OPTIONS}
          selectedIds={form.nice}
          onChange={(id, selected) => setSelected('nice', id, selected)}
        />
      </View>

      <View style={styles.groupSpacing}>
        <SectionHeader
          title="Preferred house rules"
          helper="Helps match you with compatible house guidelines."
        />
        <PreferenceGroup
          options={HOUSE_RULE_OPTIONS}
          selectedIds={form.rules}
          onChange={(id, selected) => setSelected('rules', id, selected)}
        />
      </View>
    </View>
  );
}
