import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey, x-session-token',
};

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export function errorResponse(message: string, status = 400): Response {
  return jsonResponse({ error: message }, status);
}

export function createServiceClient() {
  const url = Deno.env.get('SUPABASE_URL')!;
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function createAnonClient() {
  const url = Deno.env.get('SUPABASE_URL')!;
  const key = Deno.env.get('SUPABASE_ANON_KEY')!;
  return createClient(url, key, { auth: { persistSession: false } });
}

// Сессии Telegram: возвращает user_id из токена сессии.
// В MVP используем подписанный JWT с telegram_id и user_id.
export interface SessionPayload {
  userId: string;
  telegramId: number;
  exp: number;
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = JSON.parse(atob(parts[1]));
    if (payload.exp && Date.now() / 1000 > payload.exp) return null;
    return { userId: payload.sub, telegramId: payload.telegram_id, exp: payload.exp };
  } catch {
    return null;
  }
}

// Проверка подписи Telegram initData (HMAC-SHA256)
async function sha256(data: string): Promise<ArrayBuffer> {
  const encoder = new TextEncoder();
  return await crypto.subtle.digest('SHA-256', encoder.encode(data));
}

function bufToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmacSha256(key: ArrayBuffer | string, data: string): Promise<ArrayBuffer> {
  const encoder = new TextEncoder();
  let cryptoKey: CryptoKey;
  if (typeof key === 'string') {
    cryptoKey = await crypto.subtle.importKey('raw', encoder.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  } else {
    cryptoKey = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  }
  return await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(data));
}

export async function verifyTelegramInitData(initData: string, botToken: string): Promise<{ valid: boolean; user?: Record<string, unknown>; authDate?: number }> {
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return { valid: false };
    params.delete('hash');
    const dataCheckString = Array.from(params.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('\n');
    const secretKey = await hmacSha256('WebAppData', botToken);
    const computedHash = bufToHex(await hmacSha256(secretKey, dataCheckString));
    if (computedHash !== hash) return { valid: false };
    const authDate = parseInt(params.get('auth_date') ?? '0', 10);
    if (!authDate) return { valid: false };
    const now = Math.floor(Date.now() / 1000);
    if (now - authDate > 86400) return { valid: false }; // 24 часа
    const userJson = params.get('user');
    const user = userJson ? JSON.parse(userJson) : undefined;
    return { valid: true, user, authDate };
  } catch {
    return { valid: false };
  }
}

// Создание простого подписанного session token (JWT-подобный, HMAC-SHA256).
export async function createSessionToken(userId: string, telegramId: number, secret: string): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = { sub: userId, telegram_id: telegramId, exp: Math.floor(Date.now() / 1000) + 86400 * 7 };
  const enc = (o: unknown) => btoa(JSON.stringify(o)).replace(/=/g, '');
  const data = `${enc(header)}.${enc(payload)}`;
  const sig = bufToHex(await hmacSha256(secret, data));
  return `${data}.${sig}`;
}

export async function signSessionToken(userId: string, telegramId: number): Promise<string> {
  const secret = Deno.env.get('SUPABASE_ANON_KEY')!;
  return createSessionToken(userId, telegramId, secret);
}

export async function verifySignedToken(token: string): Promise<SessionPayload | null> {
  try {
    const secret = Deno.env.get('SUPABASE_ANON_KEY')!;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const data = `${parts[0]}.${parts[1]}`;
    const expectedSig = bufToHex(await hmacSha256(secret, data));
    if (expectedSig !== parts[2]) return null;
    const payload = JSON.parse(atob(parts[1]));
    if (payload.exp && Date.now() / 1000 > payload.exp) return null;
    return { userId: payload.sub, telegramId: payload.telegram_id, exp: payload.exp };
  } catch {
    return null;
  }
}

// Простой content-фильтр для предварительной разметки подозрительных желаний
export function autoFlagReasons(text: string): string[] {
  const flags: string[] = [];
  const lower = text.toLowerCase();
  const phonePattern = /(\+?\d[\d\s\-\(\)]{7,}\d)/;
  const urlPattern = /(https?:\/\/|www\.|t\.me\/|@[\w_]{3,})/i;
  const emailPattern = /[\w.]+@[\w.]+\.\w+/;
  const profanity = ['хуй', 'пизд', 'ебат', 'ебан', 'бля', 'сука', 'идиот', 'долбо'];
  if (phonePattern.test(text)) flags.push('Похоже на номер телефона');
  if (urlPattern.test(text)) flags.push('Содержит ссылку или @username');
  if (emailPattern.test(text)) flags.push('Похоже на email');
  if (profanity.some((w) => lower.includes(w))) flags.push('Возможная нецензурная лексика');
  if (text.length > 0 && !/[\u0400-\u04FFa-zA-Z]/.test(text)) flags.push('Нет букв — возможно бессмысленный текст');
  return flags;
}
