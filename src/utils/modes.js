export const MODE_OPTIONS = [
  { value: 'wheel', label: 'Spinning wheel', description: 'A wheel that slows to a stop' },
  { value: 'reel', label: 'Slot reel', description: 'A reel that rolls to a stop' },
  { value: 'cards', label: 'Card shuffle', description: 'Face-down cards, one is revealed' },
  { value: 'names', label: 'Name cycling', description: 'Names flash by and slow down' },
  { value: 'countdown', label: 'Countdown reveal', description: 'A countdown, then the reveal' }
];
export const MAX_WHEEL = 48;
export const MAX_CARDS = 12;
export function modeLabel(v) {
  const m = MODE_OPTIONS.find((o) => o.value === v);
  return m ? m.label : 'Spinning wheel';
}
// The mode that can actually display this many options.
export function effectiveMode(mode, count) {
  if (mode === 'wheel' && count > MAX_WHEEL) return 'reel';
  if (mode === 'cards' && count > MAX_CARDS) return 'reel';
  return mode;
}
