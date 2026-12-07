import { getOrnamentOption } from '../config/ornamentConfig';

interface Props {
  color: string;
  pattern: string;
  size?: number;
  isPending?: boolean;
  isMine?: boolean;
  animateDrop?: boolean;
  sway?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

export default function Ornament({
  color, pattern, size = 40, isPending, isMine, animateDrop, sway, onClick, ariaLabel,
}: Props) {
  const option = getOrnamentOption(color, pattern);
  const classes = ['ornament'];
  if (isPending) classes.push('ornament--pending');
  if (isMine) classes.push('ornament--mine');
  if (animateDrop) classes.push('ornament--dropping');
  if (sway) classes.push('ornament--sway');

  return (
    <div
      className={classes.join(' ')}
      style={{ width: size, height: size }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      aria-label={ariaLabel}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <img
        className="ornament__image"
        src={option.image}
        alt=""
        aria-hidden="true"
        style={{ transform: `translate(${option.offsetX * size}px, ${option.offsetY * size}px)` }}
      />
    </div>
  );
}
