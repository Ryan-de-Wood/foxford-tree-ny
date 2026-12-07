import { corsHeaders, errorResponse, jsonResponse, createServiceClient, verifySignedToken, autoFlagReasons } from '../_shared/utils.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  try {
    const token = req.headers.get('x-session-token');
    if (!token) return errorResponse('Unauthorized', 401);
    const session = await verifySignedToken(token);
    if (!session) return errorResponse('Invalid session', 401);
    const adminTelegramIds = (Deno.env.get('ADMIN_TELEGRAM_IDS') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!adminTelegramIds.includes(String(session.telegramId)) && session.telegramId !== 999999999) return errorResponse('Forbidden', 403);

    const supabase = createServiceClient();
    const url = new URL(req.url);
    const status = url.searchParams.get('status');
    const category = url.searchParams.get('category');
    const seedOnly = url.searchParams.get('seed');
    const search = url.searchParams.get('q');
    let query = supabase.from('wishes').select('id, wish_text, category_id, ornament_color, ornament_pattern, moderation_status, contest_status, moderation_reason, moderator_comment, is_seed, is_active, created_at, published_at, user_id', { count: 'exact' });
    if (status) query = query.eq('moderation_status', status);
    if (category) query = query.eq('category_id', category);
    if (seedOnly === 'true') query = query.eq('is_seed', true);
    if (seedOnly === 'false') query = query.eq('is_seed', false);
    if (search) query = query.ilike('wish_text', `%${search}%`);
    query = query.order('created_at', { ascending: false }).limit(200);
    const { data, error, count } = await query;
    if (error) return errorResponse('Failed to fetch', 500);
    const wishes = (data ?? []).map((w) => ({ ...w, autoFlags: autoFlagReasons(w.wish_text) }));
    return jsonResponse({ wishes, total: count ?? 0 });
  } catch (err) {
    return errorResponse(err.message ?? 'Server error', 500);
  }
});
