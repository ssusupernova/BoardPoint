export const EMERGENCY_RELATIONSHIP_OPTIONS = [
  'Mother',
  'Father',
  'Parent',
  'Stepmother',
  'Stepfather',
  'Brother',
  'Sister',
  'Sibling',
  'Grandmother',
  'Grandfather',
  'Grandparent',
  'Spouse',
  'Partner',
  'Son',
  'Daughter',
  'Aunt',
  'Uncle',
  'Cousin',
  'Niece',
  'Nephew',
  'Guardian',
  'Relative',
  'Friend',
  'Roommate',
  'Colleague',
  'Other',
] as const;

export const EMERGENCY_RELATIONSHIP_SELECT_OPTIONS = EMERGENCY_RELATIONSHIP_OPTIONS.map(
  (label) => ({ label, value: label }),
);

/**
 * Split a saved relationship string into dropdown selection + custom "Other" text.
 * Preserves existing custom relationship values by mapping them to `Other` + custom input.
 */
export function splitRelationshipValue(saved: string): {
  selected: string;
  custom: string;
} {
  const trimmed = saved.trim();
  if (!trimmed) return { selected: '', custom: '' };
  const exact = EMERGENCY_RELATIONSHIP_OPTIONS.find(
    (option) => option.toLowerCase() === trimmed.toLowerCase(),
  );
  if (exact) return { selected: exact, custom: '' };
  return { selected: 'Other', custom: trimmed };
}

export function resolveRelationshipValue(selected: string, custom: string): string {
  if (selected === 'Other') return custom.trim();
  return selected.trim();
}
