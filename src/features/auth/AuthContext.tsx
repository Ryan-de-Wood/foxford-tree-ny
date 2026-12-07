import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { authenticate, getCurrentUser } from '../../services/api';
import { initTelegram } from '../../services/telegram';
import type { AppUser } from '../../types/campaign';

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  error: string | null;
  login: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const login = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authenticate();
      setUser(res.user);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка авторизации');
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    const u = getCurrentUser();
    if (u) setUser({ ...u });
  };

  useEffect(() => {
    initTelegram();
    login();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, error, login, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
