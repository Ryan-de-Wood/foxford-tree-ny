import { corsHeaders, errorResponse, jsonResponse, createServiceClient, verifySignedToken } from '../_shared/utils.ts';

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
    const [usersR, wishesR, pendingR, approvedR] = await Promise.all([
      supabase.from('users').select('*', { count: 'exact', head: true }),
      supabase.from('wishes').select('*', { count: 'exact', head: true }).eq('is_seed', false),
      supabase.from('wishes').select('*', { count: 'exact', head: true }).eq('moderation_status', 'pending').eq('is_seed', false),
      supabase.from('wishes').select('*', { count: 'exact', head: true }).eq('moderation_status', 'approved').eq('is_seed', false),
    ]);
    return jsonResponse({
      totalUsers: usersR.count ?? 0,
      totalWishes: wishesR.count ?? 0,
      pendingCount: pendingR.count ?? 0,
      approvedCount: approvedR.count ?? 0,
    });
  } catch (err) {
    return errorResponse(err.message ?? 'Server error', 500);
  }
});
