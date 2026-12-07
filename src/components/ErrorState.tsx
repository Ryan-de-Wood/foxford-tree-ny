import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  message?: string;
  onRetry?: () => void;
}

export default function ErrorState({ message, onRetry }: Props) {
  return (
    <div className="error-state">
      <AlertCircle size={40} className="error-state__icon" aria-hidden />
      <p className="text-muted">{message ?? 'Что-то пошло не так. Проверьте подключение к интернету.'}</p>
      {onRetry && (
        <button className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={16} />
          Повторить
        </button>
      )}
    </div>
  );
}
