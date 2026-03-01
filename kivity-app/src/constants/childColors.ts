/**
 * Canonical child color palette — single source of truth used by
 * OnboardingWizard, ChildProfileForm, and any other place that lets
 * users pick a colour for a child profile.
 */
export const CHILD_COLORS: { label: string; value: string }[] = [
  { label: 'Cyan',    value: '#06B6D4' },
  { label: 'Blue',    value: '#3B82F6' },
  { label: 'Indigo',  value: '#6366F1' },
  { label: 'Purple',  value: '#8B5CF6' },
  { label: 'Pink',    value: '#EC4899' },
  { label: 'Red',     value: '#EF4444' },
  { label: 'Orange',  value: '#F97316' },
  { label: 'Amber',   value: '#F59E0B' },
  { label: 'Emerald', value: '#10B981' },
  { label: 'Teal',    value: '#14B8A6' },
];

/** Convenience array of just the hex values */
export const CHILD_COLOR_VALUES = CHILD_COLORS.map((c) => c.value);
