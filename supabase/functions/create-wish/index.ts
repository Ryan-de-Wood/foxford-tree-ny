import { corsHeaders, errorResponse, jsonResponse, createServiceClient, verifySignedToken, autoFlagReasons } from '../_shared/utils.ts';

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
    const { wishText, categoryId, ornamentColor, ornamentPattern, idempotencyKey } = body;
    const trimmed = (wishText ?? '').trim();
    if (trimmed.length < MIN_LEN || trimmed.length > MAX_LEN) return errorResponse('Текст должен быть от 5 до 120 символов', 400);
    if (!categoryId) return errorResponse('Выберите категорию', 400);
    if (!VALID_COLORS.includes(ornamentColor)) return errorResponse('Недопустимый цвет', 400);
    if (!VALID_PATTERNS.includes(ornamentPattern)) return errorResponse('Недопустимый узор', 400);
    if (!idempotencyKey || idempotencyKey.length < 4) return errorResponse('Требуется ключ идемпотентности', 400);

    const supabase = createServiceClient();
    const { data, error } = await supabase.rpc('create_user_wish', {
      p_user_id: session.userId, p_wish_text: trimmed, p_category_id: categoryId,
      p_ornament_color: ornamentColor, p_ornament_pattern: ornamentPattern, p_idempotency_key: idempotencyKey,
    });
    if (error) {
      if (error.message.includes('active_wish_exists')) return errorResponse('У вас уже есть активное желание', 409);
      if (error.message.includes('invalid_wish_length')) return errorResponse('Недопустимая длина текста', 400);
      return errorResponse('Не удалось сохранить желание', 500);
    }
    if (!data || data.length === 0) return errorResponse('Не удалось сохранить желание', 500);
    const w = data[0];
    return jsonResponse({
      id: w.id, wishText: w.wish_text, categoryId: w.category_id, ornamentColor: w.ornament_color, ornamentPattern: w.ornament_pattern,
      moderationStatus: w.moderation_status, contestStatus: w.contest_status, moderationReason: null, moderatorComment: null,
      isSeed: w.is_seed, createdAt: w.created_at, updatedAt: w.created_at, publishedAt: null,
    });
  } catch (err) {
    return errorResponse(err.message ?? 'Server error', 500);
  }
});
