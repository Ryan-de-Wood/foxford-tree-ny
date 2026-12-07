import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import Ornament from './Ornament';
import { getOrnamentLabel } from '../config/ornamentConfig';
import { getCategoryLabel } from '../config/wishCategories';
import type { PublicWish } from '../types/campaign';

interface Props {
  wish: PublicWish | null;
  open: boolean;
  onClose: () => void;
}

export default function WishBottomSheet({ wish, open, onClose }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!wish) return null;

  return (
    <>
      <div
        className={`bottom-sheet-overlay ${open ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <div
        ref={sheetRef}
        className={`bottom-sheet ${open ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Просмотр желания"
      >
        <div className="bottom-sheet__handle" />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-2)' }}>
          <button className="icon-btn" onClick={onClose} aria-label="Закрыть">
            <X size={20} />
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)' }}>
          <Ornament
            color={wish.ornamentColor}
            pattern={wish.ornamentPattern}
            size={72}
          />
          <span className="status-badge status-approved" style={{ background: 'rgba(23,76,60,0.08)' }}>
            {wish.isSeed ? 'Пример желания' : 'Одобренное желание'}
          </span>
          <p style={{ fontSize: '1.125rem', fontWeight: 600, textAlign: 'center', lineHeight: 1.4 }}>
            {wish.wishText}
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-4)', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            <span>Категория: {getCategoryLabel(wish.categoryId)}</span>
            <span>Дизайн: {getOrnamentLabel(wish.ornamentColor, wish.ornamentPattern)}</span>
          </div>
          <button className="btn btn-secondary w-full" onClick={onClose}>
            Закрыть
          </button>
        </div>
      </div>
    </>
  );
}
