import { Outlet } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function AppLayout() {
  const { loading, error, login } = useAuth();

  if (loading) {
    return (
      <div className="app-container">
        <main className="app-main no-nav">
          <div className="section text-center" style={{ paddingTop: 'var(--space-7)' }}>
            <div className="skeleton" style={{ width: 120, height: 120, margin: '0 auto var(--space-5)', borderRadius: '50%' }} />
            <div className="skeleton" style={{ height: 24, width: '60%', margin: '0 auto var(--space-3)' }} />
            <div className="skeleton" style={{ height: 16, width: '40%', margin: '0 auto' }} />
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-container">
        <main className="app-main no-nav">
          <div className="error-state" style={{ paddingTop: 'var(--space-7)' }}>
            <AlertTriangle size={40} color="var(--color-red)" aria-hidden />
            <p className="text-muted">
              {error === 'no_init_data' || error === 'initData required'
                ? 'Приложение должно открываться внутри Telegram.'
                : 'Не удалось авторизоваться. Попробуйте снова.'}
            </p>
            <button className="btn btn-secondary btn-sm" onClick={login}>
              <RefreshCw size={16} />
              Повторить
            </button>
          </div>
        </main>
      </div>
    );
  }

  return <div className="app-container"><Outlet /></div>;
}
