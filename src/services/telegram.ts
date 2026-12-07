import { campaignConfig } from '../config/campaignConfig';

function getWebApp() {
  return typeof window !== 'undefined' && window.Telegram ? window.Telegram.WebApp : null;
}

export function initTelegram(): void {
  const tg = getWebApp();
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
    tg.setHeaderColor('#174C3C');
    tg.setBackgroundColor('#F4F1E8');
  } catch {
    // ignore
  }
}

export function getInitData(): string {
  const tg = getWebApp();
  return tg?.initData ?? '';
}

export function getStartParam(): string | null {
  const tg = getWebApp();
  return tg?.initDataUnsafe?.start_param ?? null;
}

export function getTelegramUser(): { id: number; first_name?: string; username?: string } | null {
  const tg = getWebApp();
  return tg?.initDataUnsafe?.user ?? null;
}

export function isInTelegram(): boolean {
  const tg = getWebApp();
  return !!tg && tg.platform !== 'unknown' && tg.initData.length > 0;
}

export function hapticImpact(style: 'light' | 'medium' | 'heavy' = 'light'): void {
  const tg = getWebApp();
  tg?.HapticFeedback?.impactOccurred(style);
}

export function hapticNotify(type: 'success' | 'error' | 'warning'): void {
  const tg = getWebApp();
  tg?.HapticFeedback?.notificationOccurred(type);
}

export function openTelegramLink(url: string): void {
  const tg = getWebApp();
  if (tg?.openTelegramLink) {
    tg.openTelegramLink(url);
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export function openExternalLink(url: string): void {
  const tg = getWebApp();
  if (tg?.openLink) {
    tg.openLink(url);
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export function closeApp(): void {
  const tg = getWebApp();
  tg?.close?.();
}

export function getAppDeepLink(referralCode?: string): string {
  const payload = referralCode ? `ref_${referralCode}` : campaignConfig.appStartAppPayload;
  return `https://t.me/${campaignConfig.botUsername}/${campaignConfig.appShortName}?startapp=${payload}`;
}
