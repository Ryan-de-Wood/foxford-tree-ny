export type CampaignPhase =
  | 'before_start'
  | 'submissions_open'
  | 'moderation'
  | 'waiting_for_results'
  | 'results_published';

export type ModerationStatus = 'pending' | 'approved' | 'rejected' | 'needs_edit';
export type ContestStatus = 'not_participating' | 'waiting_draw' | 'selected' | 'not_selected';

export interface PublicWish {
  id: string;
  wishText: string;
  categoryId: string;
  ornamentColor: string;
  ornamentPattern: string;
  isSeed: boolean;
  publishedAt: string | null;
}

export interface PublicWishesResponse {
  approvedCount: number;
  wishes: PublicWish[];
}

export interface MyWish {
  id: string;
  wishText: string;
  categoryId: string;
  ornamentColor: string;
  ornamentPattern: string;
  moderationStatus: ModerationStatus;
  contestStatus: ContestStatus;
  moderationReason: string | null;
  moderatorComment: string | null;
  isSeed: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface CampaignStatusResponse {
  serverNow: number;
  submissionDeadline: string;
  winnersAnnouncementDate: string;
  phase: CampaignPhase;
  submissionsOpen: boolean;
}

export interface CreateWishRequest {
  wishText: string;
  categoryId: string;
  ornamentColor: string;
  ornamentPattern: string;
  idempotencyKey: string;
}

export interface AuthResponse {
  user: {
    id: string;
    telegramId: number;
    firstName: string | null;
    referralCode: string;
    hasActiveWish: boolean;
  };
  sessionToken: string;
}

export interface AppUser {
  id: string;
  telegramId: number;
  firstName: string | null;
  referralCode: string;
  hasActiveWish: boolean;
}
