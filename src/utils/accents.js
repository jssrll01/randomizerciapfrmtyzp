// One accent is active at a time. Each preset has a light and a dark variant.
export const ACCENTS = [
  { id: 'teal', label: 'Teal',
    light: { base: '#0f766e', hover: '#115e59', soft: '#e1f3f0', contrast: '#ffffff' },
    dark: { base: '#2dd4bf', hover: '#5eead4', soft: '#12312e', contrast: '#04201d' } },
  { id: 'emerald', label: 'Emerald',
    light: { base: '#15803d', hover: '#166534', soft: '#e3f4e8', contrast: '#ffffff' },
    dark: { base: '#4ade80', hover: '#86efac', soft: '#14301f', contrast: '#04210f' } },
  { id: 'amber', label: 'Amber',
    light: { base: '#b45309', hover: '#92400e', soft: '#fbefd9', contrast: '#ffffff' },
    dark: { base: '#fbbf24', hover: '#fcd34d', soft: '#3a2c0f', contrast: '#2a1c02' } },
  { id: 'coral', label: 'Coral',
    light: { base: '#c2410c', hover: '#9a3412', soft: '#fde8dd', contrast: '#ffffff' },
    dark: { base: '#fb923c', hover: '#fdba74', soft: '#3a2112', contrast: '#2b1202' } },
  { id: 'rose', label: 'Rose',
    light: { base: '#be123c', hover: '#9f1239', soft: '#fde4ea', contrast: '#ffffff' },
    dark: { base: '#fb7185', hover: '#fda4af', soft: '#3b1620', contrast: '#2b0610' } },
  { id: 'ocean', label: 'Ocean',
    light: { base: '#0369a1', hover: '#075985', soft: '#e0f0fa', contrast: '#ffffff' },
    dark: { base: '#38bdf8', hover: '#7dd3fc', soft: '#0f2f40', contrast: '#02202f' } }
];

export function getAccent(id) {
  return ACCENTS.find((a) => a.id === id) || ACCENTS[0];
}
