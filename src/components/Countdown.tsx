import { useEffect, useState } from 'react';
import { splitCountdown, type CountdownParts } from '../features/campaign/campaignPhase';

interface Props {
  secondsLeft: number;
  compact?: boolean;
}

export default function Countdown({ secondsLeft, compact }: Props) {
  const [parts, setParts] = useState<CountdownParts>(splitCountdown(secondsLeft));

  useEffect(() => {
    setParts(splitCountdown(secondsLeft));
    const id = setInterval(() => {
      setParts(splitCountdown(Math.max(0, secondsLeft - 1)));
    }, 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  if (compact) {
    return (
      <span className="text-muted" style={{ fontSize: '0.8125rem' }}>
        {parts.days > 0 && `${parts.days}д `}
        {String(parts.hours).padStart(2, '0')}ч : {String(parts.minutes).padStart(2, '0')}м
      </span>
    );
  }

  return (
    <div className="countdown" role="timer" aria-live="polite">
      <div className="countdown__unit">
        <span className="countdown__num">{String(parts.days).padStart(2, '0')}</span>
        <span className="countdown__label">дней</span>
      </div>
      <div className="countdown__unit">
        <span className="countdown__num">{String(parts.hours).padStart(2, '0')}</span>
        <span className="countdown__label">часов</span>
      </div>
      <div className="countdown__unit">
        <span className="countdown__num">{String(parts.minutes).padStart(2, '0')}</span>
        <span className="countdown__label">минут</span>
      </div>
    </div>
  );
}
