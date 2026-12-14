export const MEASUREMENT_UNIT_OPTIONS = [
  { label: 'g', value: 'g' },
  { label: 'kg', value: 'kg' },
  { label: 'ml', value: 'ml' },
  { label: 'L', value: 'L' },
  { label: 'pcs', value: 'pcs' },
  { label: 'pack', value: 'pack' },
  { label: 'dozen', value: 'dozen' },
];

export function parseUnitValue(rawUnit = '') {
  const trimmed = String(rawUnit || '').trim();
  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(.+)$/);
  if (!match) {
    return { quantity: '1', unit: trimmed || 'kg' };
  }
  return {
    quantity: match[1],
    unit: match[2].trim(),
  };
}

export function formatUnitValue(quantity, unit) {
  return `${String(quantity).trim()} ${String(unit).trim()}`.trim();
}

export function getUnitOptions(currentUnit) {
  if (!currentUnit) return MEASUREMENT_UNIT_OPTIONS;
  const exists = MEASUREMENT_UNIT_OPTIONS.some((opt) => opt.value === currentUnit);
  return exists
    ? MEASUREMENT_UNIT_OPTIONS
    : [{ label: currentUnit, value: currentUnit }, ...MEASUREMENT_UNIT_OPTIONS];
}
