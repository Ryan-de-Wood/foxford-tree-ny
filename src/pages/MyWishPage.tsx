import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit3, Share2, BookOpen, Sparkles, Clock } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import BottomNavigation from '../components/BottomNavigation';
import OrnamentPreview from '../components/OrnamentPreview';
import OrnamentPicker from '../components/OrnamentPicker';
import WishStatus from '../components/WishStatus';
import Countdown from '../components/Countdown';
import LoadingSkeleton from '../components/LoadingSkeleton';
import ErrorState from '../components/ErrorState';
import { fetchMyWish, fetchCampaignStatus, updateWish } from '../services/api';
import { contentConfig } from '../config/contentConfig';
import { campaignConfig } from '../config/campaignConfig';
import { openTelegramLink, getAppDeepLink, hapticNotify } from '../services/telegram';
import { useAuth } from '../features/auth/AuthContext';
import type { MyWish, CampaignStatusResponse } from '../types/campaign';

export default function MyWishPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [wish, setWish] = useState<MyWish | null>(null);
  const [campaign, setCampaign] = useState<CampaignStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState('');
  const [editColor, setEditColor] = useState('');
  const [editPattern, setEditPattern] = useState('');
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const camp = await fetchCampaignStatus();
      setCampaign(camp);
      const my = await fetchMyWish();
      setWish(my);
      if (my) {
        setEditText(my.wishText);
        setEditColor(my.ornamentColor);
        setEditPattern(my.ornamentPattern);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка загрузки');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const canEdit = wish && (
    (wish.moderationStatus === 'pending' && campaignConfig.allowEditingPendingWish) ||
    wish.moderationStatus === 'needs_edit'
  );

  const handleSave = async () => {
    if (!wish) return;
    const trimmed = editText.trim();
    if (trimmed.length < campaignConfig.minWishLength || trimmed.length > campaignConfig.maxWishLength) {
      setEditError('Текст должен быть от 5 до 120 символов');
      return;
    }
    setSaving(true);
    setEditError(null);
    try {
      const updated = await updateWish(wish.id, trimmed, editColor, editPattern);
      setWish(updated);
      setEditing(false);
      hapticNotify('success');
    } catch (e) {
      setEditError(e instanceof Error ? e.message : 'Не удалось сохранить');
      hapticNotify('error');
    } finally {
      setSaving(false);
    }
  };

  const handleShare = () => {
    const referralCode = user?.referralCode;
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(getAppDeepLink(referralCode))}&text=${encodeURIComponent(contentConfig.sharePrompt)}`;
    openTelegramLink(shareUrl);
  };

  if (loading) {
    return (
      <>
        <AppHeader onHelp={() => navigate('/about')} />
        <main className="app-main page-my-wish">
          <div className="section">
            <LoadingSkeleton height={200} lines={4} />
          </div>
        </main>
        <BottomNavigation />
      </>
    );
  }

  if (error) {
    return (
      <>
        <AppHeader onHelp={() => navigate('/about')} />
        <main className="app-main page-my-wish">
          <ErrorState message={error} onRetry={load} />
        </main>
        <BottomNavigation />
      </>
    );
  }

  if (!wish) {
    return (
      <>
        <AppHeader onHelp={() => navigate('/about')} />
        <main className="app-main page-my-wish">
          <div className="section text-center fade-in" style={{ paddingTop: 'var(--space-7)' }}>
            <Sparkles size={48} color="var(--color-gold)" aria-hidden />
            <h1 className="mt-4 mb-2"><span style={{ color: '#25262e' }}>Ты ещё не повесил(а) желание</span></h1>
            <p className="text-muted mb-5">
              <span style={{ color: '#25262e' }}>Создай свой новогодний шар и добавь его на общую ёлку</span>
            </p>
            {campaign?.submissionsOpen ? (
              <button className="btn btn-primary" onClick={() => navigate('/create')}>
                <Sparkles size={18} />
                Создать шар
              </button>
            ) : (
              <p className="text-muted">Приём желаний завершён</p>
            )}
          </div>
        </main>
        <BottomNavigation />
      </>
    );
  }

  return (
    <>
      <AppHeader onHelp={() => navigate('/about')} />
      <main className="app-main page-my-wish">
        <div className="section fade-in">
          <h1 className="page-title"><span style={{ color: '#25262e' }}>Мой шар</span></h1>
          <div className="card my-wish-card text-center mb-4">
            {editing ? (
              <div className="flex flex-col gap-3">
                <OrnamentPreview color={editColor} pattern={editPattern} size={72} />
                <OrnamentPicker
                  color={editColor}
                  pattern={editPattern}
                  onColorChange={(nextColor) => {
                    setEditColor(nextColor);
                    setEditPattern('single');
                  }}
                />
                <textarea
                  className="textarea"
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  maxLength={campaignConfig.maxWishLength}
                  rows={3}
                  aria-label="Редактирование желания"
                />
                <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {editText.length}/{campaignConfig.maxWishLength}
                </span>
                {editError && (
                  <p style={{ color: 'var(--color-red)', fontSize: '0.875rem' }}>{editError}</p>
                )}
                <div className="flex gap-3">
                  <button className="btn btn-secondary flex-1" onClick={() => setEditing(false)} disabled={saving}>
                    Отмена
                  </button>
                  <button className="btn btn-primary flex-1" onClick={handleSave} disabled={saving}>
                    {saving ? 'Сохранение...' : 'Сохранить'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="eyebrow">Вы загадали</p>
                <OrnamentPreview
                  color={wish.ornamentColor}
                  pattern={wish.ornamentPattern}
                  size={80}
                  showText
                  showCategory
                  wishText={wish.wishText}
                  categoryId={wish.categoryId}
                />
                <div className="mt-4">
                  <WishStatus moderationStatus={wish.moderationStatus} contestStatus={wish.contestStatus} />
                </div>
                {wish.moderationReason && (
                  <p className="mt-3" style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                    {wish.moderationStatus === 'rejected' ? 'Причина: ' : 'Комментарий: '}
                    {wish.moderationReason}
                  </p>
                )}
                <p className="text-muted mt-3" style={{ fontSize: '0.75rem' }}>
                  <span style={{ color: '#25262e' }}>Отправлено: {new Date(wish.createdAt).toLocaleDateString('ru-RU')}</span>
                </p>
              </>
            )}
          </div>

          {campaign && campaign.submissionsOpen && (
            <div className="card mb-4 text-center">
              <Clock size={20} color="var(--color-text-muted)" style={{ margin: '0 auto var(--space-2)' }} aria-hidden />
              <p className="text-muted mb-3" style={{ fontSize: '0.875rem' }}><span style={{ color: '#25262e' }}>{contentConfig.countdownLabel}</span></p>
              <Countdown secondsLeft={Math.max(0, Math.floor((new Date(campaign.submissionDeadline).getTime() - campaign.serverNow) / 1000))} />
            </div>
          )}

          <div className="flex flex-col gap-3">
            {canEdit && !editing && (
              <button className="btn btn-secondary" onClick={() => setEditing(true)}>
                <Edit3 size={18} />
                Редактировать
              </button>
            )}
            {wish.moderationStatus === 'approved' && (
              <button className="btn btn-secondary" onClick={handleShare}>
                <Share2 size={18} />
                {contentConfig.sharePrompt}
              </button>
            )}
            <button className="btn btn-ghost" onClick={() => navigate('/rules')}>
              <BookOpen size={18} />
              Узнать правила
            </button>
          </div>
        </div>
      </main>
      <BottomNavigation />
    </>
  );
}
