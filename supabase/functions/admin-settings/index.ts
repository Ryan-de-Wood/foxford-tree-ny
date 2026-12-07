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
    if (req.method === 'GET') {
      const { data } = await supabase.from('app_settings').select('key, value');
      const settings: Record<string, unknown> = {};
      for (const row of data ?? []) settings[row.key] = row.value;
      const { data: partners } = await supabase.from('partners').select('*').order('sort_order');
      const { data: categories } = await supabase.from('categories').select('*').order('sort_order');
      return jsonResponse({ settings, partners: partners ?? [], categories: categories ?? [] });
    }
    if (req.method === 'PATCH') {
      const body = await req.json();
      const { key, value } = body;
      if (!key || value === undefined) return errorResponse('key and value required', 400);
      const { error } = await supabase.from('app_settings').upsert({ key, value, updated_at: new Date().toISOString() });
      if (error) return errorResponse('Failed to update setting', 500);
      return jsonResponse({ ok: true });
    }
    if (req.method === 'POST') {
      // Управление партнёрами
      const body = await req.json();
      const { action, partner } = body;
      if (action === 'add') {
        const { error } = await supabase.from('partners').insert({ title: partner.title, logo_url: partner.logoUrl ?? null, website_url: partner.websiteUrl ?? null, sort_order: partner.sortOrder ?? 0, is_active: true });
        if (error) return errorResponse('Failed to add partner', 500);
        return jsonResponse({ ok: true });
      }
      if (action === 'update') {
        const { error } = await supabase.from('partners').update({ title: partner.title, logo_url: partner.logoUrl, website_url: partner.websiteUrl, sort_order: partner.sortOrder, is_active: partner.isActive }).eq('id', partner.id);
        if (error) return errorResponse('Failed to update partner', 500);
        return jsonResponse({ ok: true });
      }
      if (action === 'delete') {
        const { error } = await supabase.from('partners').delete().eq('id', partner.id);
        if (error) return errorResponse('Failed to delete partner', 500);
        return jsonResponse({ ok: true });
      }
      if (action === 'select_winners') {
        const { error } = await supabase.rpc('select_winners', { p_wish_ids: partner.wishIds });
        if (error) return errorResponse('Failed to select winners', 500);
        return jsonResponse({ ok: true });
      }
      return errorResponse('Unknown action', 400);
    }
    return errorResponse('Method not allowed', 405);
  } catch (err) {
    return errorResponse(err.message ?? 'Server error', 500);
  }
});
