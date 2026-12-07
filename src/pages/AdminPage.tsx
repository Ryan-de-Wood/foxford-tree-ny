import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, X, AlertTriangle, Download, Users, ListChecks, Settings as SettingsIcon, Trophy, BarChart3 } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import Ornament from '../components/Ornament';
import WishStatus from '../components/WishStatus';
import LoadingSkeleton from '../components/LoadingSkeleton';
import ErrorState from '../components/ErrorState';
import { FUNCTIONS_URL, SUPABASE_ANON_KEY, getSessionToken, getCurrentUser } from '../services/api';
import { getCategoryLabel } from '../config/wishCategories';
import { getOrnamentLabel } from '../config/ornamentConfig';

interface AdminWish {
  id: string;
  wish_text: string;
  category_id: string;
  ornament_color: string;
  ornament_pattern: string;
  moderation_status: string;
  contest_status: string;
  moderation_reason: string | null;
  is_seed: boolean;
  is_active: boolean;
  created_at: string;
  autoFlags: string[];
}

interface AdminStats {
  totalUsers: number;
  totalWishes: number;
  pendingCount: number;
  approvedCount: number;
}

interface Partner {
  id: string;
  title: string;
  logo_url: string | null;
  website_url: string | null;
  sort_order: number;
  is_active: boolean;
}

type Tab = 'queue' | 'wishes' | 'stats' | 'partners' | 'settings';

const tabs: { id: Tab; label: string; icon: typeof Users }[] = [
  { id: 'queue', label: 'Модерация', icon: ListChecks },
  { id: 'wishes', label: 'Желания', icon: Users },
  { id: 'stats', label: 'Статистика', icon: BarChart3 },
  { id: 'partners', label: 'Партнёры', icon: SettingsIcon },
  { id: 'settings', label: 'Настройки', icon: SettingsIcon },
];

function authHeaders(): Record<string, string> {
  const h: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  };
  const token = getSessionToken();
  if (token) h['x-session-token'] = token;
  return h;
}

export default function AdminPage() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [tab, setTab] = useState<Tab>('queue');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wishes, setWishes] = useState<AdminWish[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('pending');
  const [filterSeed, setFilterSeed] = useState<string>('');
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadWishes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.set('status', filterStatus);
      if (filterSeed) params.set('seed', filterSeed);
      if (search) params.set('q', search);
      const res = await fetch(`${FUNCTIONS_URL}/admin-wishes?${params}`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Ошибка загрузки');
      const data = await res.json();
      setWishes(data.wishes ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setLoading(false);
    }
  }, [filterStatus, filterSeed, search]);

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch(`${FUNCTIONS_URL}/admin-stats`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Ошибка');
      const data = await res.json();
      setStats(data);
    } catch (e) {
      // ignore
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch(`${FUNCTIONS_URL}/admin-settings`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Ошибка');
      const data = await res.json();
      setPartners(data.partners ?? []);
    } catch (e) {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (tab === 'queue' || tab === 'wishes') loadWishes();
    if (tab === 'stats') loadStats();
    if (tab === 'partners' || tab === 'settings') loadSettings();
  }, [tab, loadWishes, loadStats, loadSettings]);

  const moderate = async (wishId: string, status: string, reason?: string) => {
    if (status !== 'approved' && (!reason || reason.trim().length < 3)) {
      alert('Укажите причину');
      return;
    }
    setActionLoading(wishId + status);
    try {
      await fetch(`${FUNCTIONS_URL}/moderate-wish`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ wishId, newStatus: status, reason: reason ?? null }),
      });
      await loadWishes();
      await loadStats();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setActionLoading(null);
    }
  };

  const exportCsv = () => {
    const rows = [['ID', 'Текст', 'Категория', 'Цвет', 'Узор', 'Статус', 'Seed', 'Дата']];
    for (const w of wishes) {
      rows.push([
        w.id,
        w.wish_text.replace(/"/g, '""'),
        w.category_id,
        w.ornament_color,
        w.ornament_pattern,
        w.moderation_status,
        String(w.is_seed),
        new Date(w.created_at).toISOString(),
      ]);
    }
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wishes.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Проверка доступа: в dev mode или если пользователь авторизован
  // Реальная проверка прав происходит на сервере (ADMIN_TELEGRAM_IDS)
  if (!user) {
    return (
      <>
        <AppHeader onClose={() => navigate('/')} showClose />
        <main className="app-main no-nav">
          <ErrorState message="Нет доступа к панели модерации" />
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader onClose={() => navigate('/')} showClose />
      <main className="app-main no-nav">
        <div className="section">
          <h1 className="mb-3">Панель модерации</h1>
          <p className="text-muted mb-4" style={{ fontSize: '0.875rem' }}>
            Закрытый раздел для администраторов проекта
          </p>
        </div>

        <div className="admin-tabs">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`admin-tab ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
            >
              <Icon size={16} style={{ display: 'inline', marginRight: 4 }} />
              {label}
            </button>
          ))}
        </div>

        <div className="section">
          {error && <ErrorState message={error} onRetry={() => setError(null)} />}

          {(tab === 'queue' || tab === 'wishes') && (
            <>
              <div className="flex gap-2 mb-4" style={{ flexWrap: 'wrap' }}>
                <select className="input btn-sm" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ width: 'auto' }}>
                  <option value="">Все статусы</option>
                  <option value="pending">На проверке</option>
                  <option value="approved">Одобрено</option>
                  <option value="rejected">Отклонено</option>
                  <option value="needs_edit">Нужно исправить</option>
                </select>
                <select className="input btn-sm" value={filterSeed} onChange={(e) => setFilterSeed(e.target.value)} style={{ width: 'auto' }}>
                  <option value="">Все</option>
                  <option value="false">Пользовательские</option>
                  <option value="true">Демо</option>
                </select>
                <input
                  className="input btn-sm"
                  placeholder="Поиск..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ width: 'auto', flex: 1, minWidth: 120 }}
                />
                <button className="btn btn-secondary btn-sm" onClick={exportCsv}>
                  <Download size={16} />
                  CSV
                </button>
              </div>

              {loading ? (
                <LoadingSkeleton height={100} lines={3} />
              ) : wishes.length === 0 ? (
                <p className="text-muted">Нет желаний</p>
              ) : (
                wishes.map((w) => (
                  <ModerationCard
                    key={w.id}
                    wish={w}
                    onApprove={() => moderate(w.id, 'approved')}
                    onReject={(reason) => moderate(w.id, 'rejected', reason)}
                    onNeedsEdit={(reason) => moderate(w.id, 'needs_edit', reason)}
                    loading={actionLoading === w.id + 'approved' || actionLoading === w.id + 'rejected' || actionLoading === w.id + 'needs_edit'}
                  />
                ))
              )}
            </>
          )}

          {tab === 'stats' && stats && (
            <div className="flex flex-col gap-3">
              <StatCard label="Всего пользователей" value={stats.totalUsers} />
              <StatCard label="Всего желаний" value={stats.totalWishes} />
              <StatCard label="На проверке" value={stats.pendingCount} />
              <StatCard label="Одобрено" value={stats.approvedCount} />
            </div>
          )}

          {tab === 'partners' && (
            <div className="flex flex-col gap-2">
              {partners.length === 0 ? (
                <p className="text-muted">Партнёры не добавлены</p>
              ) : (
                partners.map((p) => (
                  <div key={p.id} className="partner-card">
                    <div className="partner-card__fallback">{p.title.slice(0, 2).toUpperCase()}</div>
                    <span style={{ flex: 1 }}>{p.title}</span>
                    {p.website_url && <span className="text-muted" style={{ fontSize: '0.75rem' }}>{p.website_url}</span>}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'settings' && (
            <div className="card">
              <p className="text-muted mb-3" style={{ fontSize: '0.875rem' }}>
                Настройки проекта (даты, тексты, FAQ) редактируются через таблицу app_settings в базе данных.
                Партнёры управляются в разделе «Партнёры».
              </p>
              <p className="text-muted" style={{ fontSize: '0.75rem' }}>
                Все изменения логируются в таблице moderation_events.
              </p>
            </div>
          )}
        </div>
      </main>
    </>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="card card-tight flex items-center justify-between">
      <span style={{ fontWeight: 600 }}>{label}</span>
      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.5rem', color: 'var(--color-forest)' }}>
        {value}
      </span>
    </div>
  );
}

function ModerationCard({
  wish, onApprove, onReject, onNeedsEdit, loading,
}: {
  wish: AdminWish;
  onApprove: () => void;
  onReject: (reason: string) => void;
  onNeedsEdit: (reason: string) => void;
  loading: boolean;
}) {
  const [showReason, setShowReason] = useState<'reject' | 'needs_edit' | null>(null);
  const [reason, setReason] = useState('');

  return (
    <div className="admin-wish-card">
      <div className="flex items-center gap-3 mb-2">
        <Ornament color={wish.ornament_color} pattern={wish.ornament_pattern} size={32} />
        <div style={{ flex: 1 }}>
          <p style={{ fontWeight: 600 }}>{wish.wish_text}</p>
          <p className="text-muted" style={{ fontSize: '0.75rem' }}>
            {getCategoryLabel(wish.category_id)} • {getOrnamentLabel(wish.ornament_color, wish.ornament_pattern)} •{' '}
            {new Date(wish.created_at).toLocaleDateString('ru-RU')}
            {wish.is_seed && ' • Демо'}
          </p>
        </div>
        <WishStatus moderationStatus={wish.moderation_status as any} contestStatus={wish.contest_status as any} />
      </div>

      {wish.autoFlags.length > 0 && (
        <div className="mb-2">
          {wish.autoFlags.map((f, i) => (
            <span key={i} className="admin-flag">
              <AlertTriangle size={12} />
              {f}
            </span>
          ))}
        </div>
      )}

      {showReason && (
        <div className="mb-3">
          <input
            className="input mb-2"
            placeholder="Причина (обязательно)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex gap-2">
            <button
              className="btn btn-primary btn-sm flex-1"
              disabled={reason.trim().length < 3 || loading}
              onClick={() => {
                showReason === 'reject' ? onReject(reason) : onNeedsEdit(reason);
                setShowReason(null);
                setReason('');
              }}
            >
              Подтвердить
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowReason(null)}>
              Отмена
            </button>
          </div>
        </div>
      )}

      {!showReason && wish.moderation_status === 'pending' && (
        <div className="flex gap-2">
          <button className="btn btn-primary btn-sm flex-1" onClick={onApprove} disabled={loading}>
            <Check size={16} />
            Одобрить
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowReason('needs_edit')} disabled={loading}>
            Нужно исправить
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowReason('reject')} disabled={loading}>
            <X size={16} />
            Отклонить
          </button>
        </div>
      )}
    </div>
  );
}
