export interface OrnamentSlot {
  id: number;
  x: number;
  y: number;
  scale: number;
}

function generateSlots(): OrnamentSlot[] {
  const slots: OrnamentSlot[] = [];
  let id = 1;
  const rows = 13;
  for (let r = 0; r < rows; r++) {
    const y = 16 + r * 5.6;
    const spread = 7 + r * 3.2;
    const count = Math.max(2, Math.min(8, 2 + r));
    const jitterSeed = r * 13;
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const baseX = 50 - spread / 2 + t * spread;
      const jitter = ((Math.sin(jitterSeed + i * 7.3) + 1) / 2 - 0.5) * 3.4;
      const x = Math.max(14, Math.min(86, baseX + jitter));
      const scale = Math.max(0.62, 1 - r * 0.03);
      slots.push({ id: id++, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, scale: Math.round(scale * 100) / 100 });
      if (slots.length >= 88) break;
    }
    if (slots.length >= 88) break;
  }
  return slots;
}

export const ornamentSlots: OrnamentSlot[] = generateSlots();

export function slotIndexForId(id: string, total: number): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return hash % total;
}
