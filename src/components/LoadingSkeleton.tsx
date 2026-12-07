interface Props {
  height?: number;
  lines?: number;
}

export default function LoadingSkeleton({ height = 80, lines = 3 }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: height / lines, width: `${90 - i * 10}%` }} />
      ))}
    </div>
  );
}
