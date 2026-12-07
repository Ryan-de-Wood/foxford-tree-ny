import { corsHeaders, errorResponse, jsonResponse, createServiceClient, verifySignedToken } from '../_shared/utils.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  try {
    const token = req.headers.get('x-session-token');
    if (!token) return errorResponse('Unauthorized', 401);
    const session = await verifySignedToken(token);
    if (!session) return errorResponse('Invalid session', 401);
    const supabase = createServiceClient();
    const { data, error } = await supabase.rpc('get_my_wish', { p_user_id: session.userId });
    if (error) return errorResponse('Failed to fetch wish', 500);
    if (!data || data.length === 0) return errorResponse('Not found', 404);
    const w = data[0];
    return jsonResponse({
      id: w.id, wishText: w.wish_text, categoryId: w.category_id, ornamentColor: w.ornament_color, ornamentPattern: w.ornament_pattern,
      moderationStatus: w.moderation_status, contestStatus: w.contest_status, moderationReason: w.moderation_reason,
      moderatorComment: w.moderator_comment, isSeed: w.is_seed, createdAt: w.created_at, updatedAt: w.updated_at, publishedAt: w.published_at,
    });
  } catch (err) {
    return errorResponse(err.message ?? 'Server error', 500);
  }
});
