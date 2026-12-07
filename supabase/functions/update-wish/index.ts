import { corsHeaders, errorResponse, jsonResponse, createServiceClient, verifySignedToken } from '../_shared/utils.ts';

const MIN_LEN = 5;
const MAX_LEN = 120;
const VALID_COLORS = ['ball-1', 'ball-2', 'ball-3', 'ball-4', 'ball-5', 'ball-6', 'ball-7', 'ball-8', 'ball-9', 'red', 'blue', 'gold', 'green', 'pink', 'purple'];
const VALID_PATTERNS = ['single', 'solid', 'snowflakes', 'stars', 'stripes', 'dots'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);
  try {
    const token = req.headers.get('x-session-token');
    if (!token) return errorResponse('Unauthorized', 401);
    const session = await verifySignedToken(token);
    if (!session) return errorResponse('Invalid session', 401);
    const body = await req.json();
    const { wishId, wishText, ornamentColor, ornamentPattern } = body;
    if (!wishId) return errorResponse('wishId required', 400);
    if (wishText) {
      const trimmed = wishText.trim();
      if (trimmed.length < MIN_LEN || trimmed.length > MAX_LEN) return errorResponse('Текст должен быть от 5 до 120 символов', 400);
    }
    if (ornamentColor && !VALID_COLORS.includes(ornamentColor)) return errorResponse('Недопустимый цвет', 400);
    if (ornamentPattern && !VALID_PATTERNS.includes(ornamentPattern)) return errorResponse('Недопустимый узор', 400);

    const supabase = createServiceClient();
    const { data, error } = await supabase.rpc('update_user_wish', {
      p_wish_id: wishId, p_user_id: session.userId,
      p_wish_text: wishText ?? null, p_ornament_color: ornamentColor ?? null, p_ornament_pattern: ornamentPattern ?? null,
    });
    if (error) {
      if (error.message.includes('approved_cannot_edit')) return errorResponse('Одобренное желание нельзя редактировать', 403);
      if (error.message.includes('wish_not_found')) return errorResponse('Желание не найдено', 404);
      return errorResponse('Не удалось обновить желание', 500);
    }
    if (!data || data.length === 0) return errorResponse('Не удалось обновить', 500);
    const w = data[0];
    const { data: full } = await supabase.rpc('get_my_wish', { p_user_id: session.userId });
    const f = full?.[0] ?? {};
    return jsonResponse({
      id: w.id, wishText: f.wish_text ?? wishText, categoryId: f.category_id, ornamentColor: f.ornament_color ?? ornamentColor,
      ornamentPattern: f.ornament_pattern ?? ornamentPattern, moderationStatus: w.moderation_status, contestStatus: f.contest_status ?? 'not_participating',
      moderationReason: f.moderation_reason ?? null, moderatorComment: f.moderator_comment ?? null, isSeed: false,
      createdAt: f.created_at, updatedAt: w.updated_at, publishedAt: f.published_at ?? null,
    });
  } catch (err) {
    return errorResponse(err.message ?? 'Server error', 500);
  }
});
