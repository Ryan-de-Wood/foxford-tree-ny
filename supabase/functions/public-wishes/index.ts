import { corsHeaders, errorResponse, jsonResponse, createAnonClient } from '../_shared/utils.ts';

const MAX_WISHES = 80;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  try {
    const supabase = createAnonClient();
    const limit = MAX_WISHES;
    const { data, error } = await supabase
      .from('wishes')
      .select('id, wish_text, category_id, ornament_color, ornament_pattern, is_seed, published_at')
      .eq('moderation_status', 'approved')
      .eq('is_active', true)
      .order('published_at', { ascending: false })
      .limit(limit);
    if (error) return errorResponse('Failed to fetch wishes', 500);
    const wishes = (data ?? []).map((w) => ({
      id: w.id, wishText: w.wish_text, categoryId: w.category_id,
      ornamentColor: w.ornament_color, ornamentPattern: w.ornament_pattern,
      isSeed: w.is_seed, publishedAt: w.published_at,
    }));
    return jsonResponse({ approvedCount: wishes.length, wishes });
  } catch (err) {
    return errorResponse(err.message ?? 'Server error', 500);
  }
});
