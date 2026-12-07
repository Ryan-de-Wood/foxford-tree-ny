import { FUNCTIONS_URL, SUPABASE_ANON_KEY } from './supabase';

export { FUNCTIONS_URL, SUPABASE_ANON_KEY };
import { getInitData, getStartParam } from './telegram';
import type {
  AuthResponse,
  CampaignStatusResponse,
  PublicWishesResponse,
  MyWish,
  CreateWishRequest,
  AppUser,
} from '../types/campaign';

let sessionToken: string | null = null;
let currentUser: AppUser | null = null;

export function setSession(token: string, user: AppUser): void {
  sessionToken = token;
  currentUser = user;
}

export function getSessionToken(): string | null {
  return sessionToken;
}

export function getCurrentUser(): AppUser | null {
  return currentUser;
}

export function clearSession(): void {
  sessionToken = null;
  currentUser = null;
}

function authHeaders(): Record<string, string> {
  const h: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  };
  if (sessionToken) h['x-session-token'] = sessionToken;
  return h;
}

async function parseResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `Ошибка ${res.status}`;
    try {
      const body = await res.json();
      msg = body.error ?? body.message ?? msg;
    } catch {
      // ignore parse
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export async function authenticate(): Promise<AuthResponse> {
  const initData = getInitData();
  if (!initData) throw new Error('no_init_data');

  const res = await fetch(`${FUNCTIONS_URL}/telegram-auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ initData, startParam: getStartParam() }),
  });
  const data = await parseResponse<AuthResponse>(res);
  setSession(data.sessionToken, data.user);
  return data;
}

export async function fetchCampaignStatus(): Promise<CampaignStatusResponse> {
  const res = await fetch(`${FUNCTIONS_URL}/campaign-status`, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
  });
  return parseResponse<CampaignStatusResponse>(res);
}

export async function fetchPublicWishes(): Promise<PublicWishesResponse> {
  const res = await fetch(`${FUNCTIONS_URL}/public-wishes`, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
  });
  return parseResponse<PublicWishesResponse>(res);
}

export async function fetchMyWish(): Promise<MyWish | null> {
  const res = await fetch(`${FUNCTIONS_URL}/my-wish`, { headers: authHeaders() });
  if (res.status === 404) return null;
  return parseResponse<MyWish>(res);
}

export async function createWish(req: CreateWishRequest): Promise<MyWish> {
  const res = await fetch(`${FUNCTIONS_URL}/create-wish`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(req),
  });
  return parseResponse<MyWish>(res);
}

export async function updateWish(
  id: string,
  wishText?: string,
  ornamentColor?: string,
  ornamentPattern?: string,
): Promise<MyWish> {
  const res = await fetch(`${FUNCTIONS_URL}/update-wish`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ wishId: id, wishText, ornamentColor, ornamentPattern }),
  });
  return parseResponse<MyWish>(res);
}

export function generateIdempotencyKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
