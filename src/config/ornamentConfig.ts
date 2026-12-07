import ball1 from '../../ball-1.png';
import ball2 from '../../ball-2.png';
import ball3 from '../../ball-3.png';
import ball4 from '../../ball-4.png';
import ball5 from '../../ball-5.png';
import ball6 from '../../ball-6.png';
import ball7 from '../../ball-7.png';
import ball8 from '../../ball-8.png';
import ball9 from '../../ball-9.png';

export interface OrnamentOption {
  id: string;
  label: string;
  image: string;
  offsetX: number;
  offsetY: number;
}

export const ornamentOptions: OrnamentOption[] = [
  { id: 'ball-1', label: 'Оранжевый шар', image: ball1, offsetX: -0.076, offsetY: -0.023 },
  { id: 'ball-2', label: 'Синий шар', image: ball2, offsetX: -0.026, offsetY: -0.023 },
  { id: 'ball-3', label: 'Фиолетовый шар', image: ball3, offsetX: 0.036, offsetY: -0.02 },
  { id: 'ball-4', label: 'Оранжевый со звёздами', image: ball4, offsetX: -0.074, offsetY: -0.009 },
  { id: 'ball-5', label: 'Синий со звёздами', image: ball5, offsetX: -0.025, offsetY: -0.012 },
  { id: 'ball-6', label: 'Фиолетовый со звёздами', image: ball6, offsetX: 0.033, offsetY: -0.006 },
  { id: 'ball-7', label: 'Оранжевый со снежинками', image: ball7, offsetX: -0.077, offsetY: -0.008 },
  { id: 'ball-8', label: 'Синий со снежинками', image: ball8, offsetX: -0.033, offsetY: -0.011 },
  { id: 'ball-9', label: 'Фиолетовый со снежинками', image: ball9, offsetX: 0.028, offsetY: -0.011 },
];

const legacyOrnamentMap: Record<string, string> = {
  'red:stripes': 'ball-1',
  'red:stars': 'ball-4',
  'red:snowflakes': 'ball-7',
  'blue:stripes': 'ball-2',
  'blue:stars': 'ball-5',
  'blue:snowflakes': 'ball-8',
  'purple:stripes': 'ball-3',
  'purple:stars': 'ball-6',
  'purple:snowflakes': 'ball-9',
  'gold:dots': 'ball-1',
};

export function getOrnamentOptionId(color: string, pattern: string): string {
  if (ornamentOptions.some((option) => option.id === color)) return color;
  return legacyOrnamentMap[`${color}:${pattern}`] ?? 'ball-1';
}

export function getOrnamentOption(color: string, pattern: string): OrnamentOption {
  const id = getOrnamentOptionId(color, pattern);
  return ornamentOptions.find((option) => option.id === id) ?? ornamentOptions[0];
}

export function getOrnamentImage(color: string, pattern: string): string {
  return getOrnamentOption(color, pattern).image;
}

export function getOrnamentLabel(color: string, pattern: string): string {
  const id = getOrnamentOptionId(color, pattern);
  return ornamentOptions.find((option) => option.id === id)?.label ?? 'Оранжевый шар';
}

export function getColorValue(id: string): string {
  return id;
}

export function getPatternLabel(id: string): string {
  return id === 'single' ? 'Выбранный дизайн' : id;
}
