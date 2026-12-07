import type { CampaignPhase } from '../../types/campaign';

export interface CampaignState {
  phase: CampaignPhase;
  serverNow: number;
  deadline: number;
  announcement: number;
  secondsLeft: number;
  label: string;
  submissionsOpen: boolean;
}

export function phaseFromTimestamps(now: number, deadline: number, announcement: number): CampaignPhase {
  if (now < deadline) return 'submissions_open';
  if (now < announcement) return 'moderation';
  return 'results_published';
}

export function labelForPhase(phase: CampaignPhase): string {
  switch (phase) {
    case 'before_start':
      return 'Скоро открытие';
    case 'submissions_open':
      return 'До конца приёма желаний';
    case 'moderation':
      return 'Приём завершён — до объявления результатов';
    case 'waiting_for_results':
      return 'До объявления результатов';
    case 'results_published':
      return 'Результаты опубликованы';
    default:
      return '';
  }
}

export function buildCampaignState(now: number, deadline: number, announcement: number): CampaignState {
  const phase = phaseFromTimestamps(now, deadline, announcement);
  const target = phase === 'submissions_open' ? deadline : phase === 'moderation' ? announcement : 0;
  const secondsLeft = target > 0 ? Math.max(0, Math.floor((target - now) / 1000)) : 0;
  return {
    phase,
    serverNow: now,
    deadline,
    announcement,
    secondsLeft,
    label: labelForPhase(phase),
    submissionsOpen: phase === 'submissions_open',
  };
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function splitCountdown(seconds: number): CountdownParts {
  const s = Math.max(0, seconds);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}
