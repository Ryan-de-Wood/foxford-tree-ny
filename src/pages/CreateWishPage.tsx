import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Loader2, Snowflake } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import OrnamentPreview from '../components/OrnamentPreview';
import OrnamentPicker from '../components/OrnamentPicker';
import { contentConfig } from '../config/contentConfig';
import { campaignConfig } from '../config/campaignConfig';
import { wishCategories } from '../config/wishCategories';
import { createWish, generateIdempotencyKey } from '../services/api';
import { hapticImpact, hapticNotify, openTelegramLink, getAppDeepLink } from '../services/telegram';
import { useAuth } from '../features/auth/AuthContext';
import type { MyWish } from '../types/campaign';

const STEPS = 3;

export default function CreateWishPage() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [step, setStep] = useState(1);
  const [wishText, setWishText] = useState('');
  const [color, setColor] = useState('ball-1');
  const [pattern] = useState('single');
  const [category, setCategory] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<MyWish | null>(null);

  const trimmed = wishText.trim();
  const textValid = trimmed.length >= campaignConfig.minWishLength && trimmed.length <= campaignConfig.maxWishLength;
  const progress = (step / STEPS) * 100;

  const handleHint = (hint: string) => {
    setWishText(hint);
    hapticImpact('light');
  };

  const next = () => {
    if (step < STEPS) {
      setStep(step + 1);
      hapticImpact('light');
    }
  };
  const back = () => {
    if (step > 1) setStep(step - 1);
    else navigate('/');
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!agreed) {
      setError('Подтвердите, что ознакомились с правилами');
      return;
    }
    if (!category) {
      setError('Выберите категорию');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const result = await createWish({
        wishText: trimmed,
        categoryId: category,
        ornamentColor: color,
        ornamentPattern: pattern,
        idempotencyKey: generateIdempotencyKey(),
      });
      hapticNotify('success');
      await refreshUser();
      setCreated(result);
    } catch (e) {
      hapticNotify('error');
      setError(e instanceof Error ? e.message : 'Не удалось отправить желание');
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    const referralCode = user?.referralCode;
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(getAppDeepLink(referralCode))}&text=${encodeURIComponent(contentConfig.sharePrompt)}`;
    return (
      <>
        <AppHeader onClose={() => navigate('/')} showClose />
        <main className="app-main no-nav create-page">
          <div className="section text-center fade-in">
            <div style={{ margin: 'var(--space-5) 0' }}>
              <OrnamentPreview color={created.ornamentColor} pattern={created.ornamentPattern} size={100} />
            </div>
            <h1 className="mb-2"><span style={{ color: '#25262e' }}>{contentConfig.successTitle}</span></h1>
            <span className="status-badge status-pending mb-4">{contentConfig.successSubtitle}</span>
            <p className="text-muted mb-5"><span style={{ color: '#25262e' }}>{contentConfig.successBody}</span></p>
            <div className="flex flex-col gap-3">
              <button className="btn btn-primary" onClick={() => openTelegramLink(shareUrl)}>
                <Snowflake size={18} />
                {contentConfig.inviteFriends}
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/')}>
                {contentConfig.backToTree}
              </button>
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader onClose={() => navigate('/')} showClose />
      <main className="app-main no-nav create-page">
        <div className="section">
          <button className="btn btn-ghost btn-sm mb-3" onClick={back}>
            <ArrowLeft size={18} />
            Назад
          </button>

          <div className="step-progress">
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>
              Шаг {step} из {STEPS}
            </span>
            <div className="step-progress__bar">
              <div className="step-progress__fill" style={{ width: `${progress}%` }} />
            </div>
          </div>

          {step === 1 && (
            <div className="fade-in">
              <h1 className="mb-2"><span style={{ color: '#25262e' }}>Чему ты хочешь научиться?</span></h1>
              <p className="text-muted mb-4" style={{ fontSize: '0.875rem' }}>
                <span style={{ color: '#25262e' }}>Напиши коротко — так желание будет хорошо смотреться на ёлке</span>
              </p>
              <textarea
                className={`textarea ${error ? 'textarea--error' : ''}`}
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                maxLength={campaignConfig.maxWishLength}
                placeholder={contentConfig.createPlaceholder}
                rows={3}
                aria-label="Текст желания"
                aria-describedby="wish-counter wish-error"
              />
              <div className="flex items-center justify-between mt-2">
                <span id="wish-counter" className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {wishText.length}/{campaignConfig.maxWishLength}
                </span>
              </div>
              {error && (
                <p id="wish-error" className="text-muted mt-2" style={{ color: 'var(--color-red)', fontSize: '0.875rem' }}>
                  {error}
                </p>
              )}
              <div className="flex gap-2 mt-3" style={{ flexWrap: 'wrap' }}>
                {contentConfig.hints.map((h) => (
                  <button key={h} className="hint-chip" onClick={() => handleHint(h)}>
                    {h}
                  </button>
                ))}
              </div>
              <p className="text-muted mt-4" style={{ fontSize: '0.75rem', lineHeight: 1.5 }}>
                <span style={{ color: '#25262e' }}>{contentConfig.safetyNote}</span>
              </p>
              <button
                className="btn btn-primary mt-5"
                onClick={next}
                disabled={!textValid}
              >
                Продолжить
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="fade-in">
              <h1 className="mb-4"><span style={{ color: '#25262e' }}>Дизайн шара</span></h1>
              <div className="ornament-current-preview text-center mb-4">
                <OrnamentPreview color={color} pattern={pattern} size={80} />
              </div>
              <OrnamentPicker
                color={color}
                pattern={pattern}
                onColorChange={(nextColor) => { setColor(nextColor); hapticImpact('light'); }}
              />
              <button className="btn btn-primary mt-5" onClick={next}>
                Продолжить
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="fade-in">
              <h1 className="mb-2"><span style={{ color: '#25262e' }}>К какой теме относится желание?</span></h1>
              <p className="text-muted mb-4" style={{ fontSize: '0.875rem' }}>
                <span style={{ color: '#25262e' }}>После отправки желание пройдёт проверку</span>
              </p>
              <div className="card text-center mb-4">
                <OrnamentPreview
                  color={color}
                  pattern={pattern}
                  size={72}
                  showText
                  showCategory={!!category}
                  wishText={trimmed}
                  categoryId={category}
                />
              </div>
              <div className="category-grid mb-4">
                {wishCategories.map((c) => (
                  <button
                    key={c.id}
                    className={`category-option ${category === c.id ? 'selected' : ''}`}
                    onClick={() => { setCategory(c.id); hapticImpact('light'); }}
                    aria-pressed={category === c.id}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              {error && (
                <p className="text-muted mb-3" style={{ color: 'var(--color-red)', fontSize: '0.875rem' }}>
                  {error}
                </p>
              )}
              <label className="checkbox-row mb-4">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                />
                <span style={{ fontSize: '0.875rem' }}>
                  Я ознакомился(-ась) с правилами проекта
                </span>
              </label>
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={submitting || !category || !agreed}
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Отправка...
                  </>
                ) : (
                  <>
                    <Check size={18} />
                    Повесить на ёлку
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
