import Ornament from './Ornament';
import { getCategoryLabel } from '../config/wishCategories';

interface Props {
  color: string;
  pattern: string;
  categoryId?: string;
  wishText?: string;
  size?: number;
  showCategory?: boolean;
  showText?: boolean;
}

export default function OrnamentPreview({
  color, pattern, categoryId, wishText, size = 80, showCategory, showText,
}: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)' }}>
      <div className="ornament-preview-wrap" style={{ width: size, height: size + 12, position: 'relative' }}>
        <Ornament color={color} pattern={pattern} size={size} />
      </div>
      {showText && wishText && (
        <p style={{ textAlign: 'center', fontWeight: 600, fontSize: '1rem', maxWidth: '280px' }}>
          {wishText}
        </p>
      )}
      {showCategory && categoryId && (
        <span className="text-muted" style={{ fontSize: '0.875rem' }}>
          {getCategoryLabel(categoryId)}
        </span>
      )}
    </div>
  );
}
