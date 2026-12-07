export type CategoryId =
  | 'study'
  | 'languages'
  | 'it'
  | 'creativity'
  | 'sport'
  | 'science'
  | 'communication'
  | 'other';

export interface WishCategory {
  id: CategoryId;
  label: string;
}

export const wishCategories: WishCategory[] = [
  { id: 'study', label: 'Учёба' },
  { id: 'languages', label: 'Языки' },
  { id: 'it', label: 'IT и технологии' },
  { id: 'creativity', label: 'Творчество' },
  { id: 'sport', label: 'Спорт' },
  { id: 'science', label: 'Наука' },
  { id: 'communication', label: 'Общение' },
  { id: 'other', label: 'Другое' },
];

export const categoryLabels: Record<string, string> = Object.fromEntries(
  wishCategories.map((c) => [c.id, c.label]),
);

export function getCategoryLabel(id: string): string {
  return categoryLabels[id] ?? 'Другое';
}
