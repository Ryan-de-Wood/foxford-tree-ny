export const campaignConfig = {
  campaignTitle: 'Ёлка желаний',
  campaignYear: 2027,
  submissionDeadline: '2026-12-20T23:59:59+03:00',
  winnersAnnouncementDate: '2026-12-28T12:00:00+03:00',
  timezone: 'Europe/Moscow',
  maxWishLength: 120,
  minWishLength: 5,
  maxApprovedWishesOnTree: 80,
  allowEditingPendingWish: true,
  allowEditingApprovedWish: false,
  fullRulesUrl: 'https://example.com/rules',
  resultsUrl: 'https://example.com/results',
  botUsername: 'YOLKA_BOT_USERNAME',
  appShortName: 'yolka',
  appStartAppPayload: 'start',
};

export const APP_DEEP_LINK = `https://t.me/${campaignConfig.botUsername}/${campaignConfig.appShortName}?startapp=${campaignConfig.appStartAppPayload}`;

export const SHARE_TEXT = 'Я повесил(а) желание на новогоднюю ёлку. Добавь своё!';

export function getShareUrl(referralCode?: string): string {
  const deepLink = referralCode
    ? `https://t.me/${campaignConfig.botUsername}/${campaignConfig.appShortName}?startapp=ref_${referralCode}`
    : APP_DEEP_LINK;
  return `https://t.me/share/url?url=${encodeURIComponent(deepLink)}&text=${encodeURIComponent(SHARE_TEXT)}`;
}
