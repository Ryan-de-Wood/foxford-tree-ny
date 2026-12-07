export interface DbUser {
  id: string;
  telegram_id: number;
  external_user_id: string | null;
  first_name: string | null;
  username: string | null;
  start_param: string | null;
  referral_code: string;
  referred_by: string | null;
  source: string | null;
  first_seen_at: string;
  last_seen_at: string;
  created_at: string;
  updated_at: string;
}
