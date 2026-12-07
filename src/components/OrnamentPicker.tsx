import OrnamentPreview from './OrnamentPreview';
import { getOrnamentOptionId, ornamentOptions } from '../config/ornamentConfig';

interface Props {
  color: string;
  pattern: string;
  onColorChange: (color: string) => void;
}

export default function OrnamentPicker({ color, pattern, onColorChange }: Props) {
  const selectedId = getOrnamentOptionId(color, pattern);

  return (
    <div className="ornament-picker">
      <fieldset>
        <legend className="section-title"><span style={{ color: '#25262e' }}>Выберите дизайн шара</span></legend>
        <div className="ornament-picker__grid ornament-picker__grid--balls">
          {ornamentOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`ornament-choice ${selectedId === option.id ? 'selected' : ''}`}
              onClick={() => onColorChange(option.id)}
              aria-label={option.label}
              aria-pressed={selectedId === option.id}
            >
              <OrnamentPreview color={option.id} pattern="single" size={64} />
              <span><span style={{ color: '#25262e' }}>{option.label}</span></span>
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
