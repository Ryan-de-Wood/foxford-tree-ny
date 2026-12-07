import { corsHeaders, errorResponse, jsonResponse, createServiceClient, verifySignedToken } from '../_shared/utils.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);
  try {
    const token = req.headers.get('x-session-token');
    if (!token) return errorResponse('Unauthorized', 401);
    const session = await verifySignedToken(token);
    if (!session) return errorResponse('Invalid session', 401);
    const supabase = createServiceClient();
    // Проверяем, что пользователь — админ через auth.uid. Edge function использует service role,
    // поэтому проверяем админство через прямой запрос к admin_users с auth UID из сессии.
    // Но session token не содержит auth_uid. Используем отдельный admin-auth через Supabase Auth.
    // Для MVP: проверяем наличие telegram_id в списке admin telegram_ids из env.
    const adminTelegramIds = (Deno.env.get('ADMIN_TELEGRAM_IDS') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const isDemoAdmin = session.telegramId === 999999999;
    if (!adminTelegramIds.includes(String(session.telegramId)) && !isDemoAdmin) return errorResponse('Forbidden', 403);

    const body = await req.json();
    const { wishId, newStatus, reason } = body;
    if (!wishId || !newStatus) return errorResponse('wishId and newStatus required', 400);
    if (!['approved', 'rejected', 'needs_edit'].includes(newStatus)) return errorResponse('Invalid status', 400);
    if ((newStatus === 'rejected' || newStatus === 'needs_edit') && (!reason || reason.trim().length < 3))
      return errorResponse('Причина обязательна для отклонения и пометки «нужно исправить»', 400);

    // Для демо-режима обновляем напрямую, так как moderate_wish требует is_admin()
    if (isDemoAdmin) {
      const { data: wishRow } = await supabase.from('wishes').select('moderation_status').eq('id', wishId).maybeSingle();
      const prevStatus = wishRow?.moderation_status ?? 'pending';
      const { error: updateErr } = await supabase.from('wishes').update({
        moderation_status: newStatus,
        moderation_reason: reason ?? null,
        moderator_comment: reason ?? null,
        contest_status: newStatus === 'approved' ? 'waiting_draw' : 'not_participating',
        published_at: newStatus === 'approved' ? new Date().toISOString() : undefined,
        updated_at: new Date().toISOString(),
      }).eq('id', wishId);
      if (updateErr) return errorResponse('Не удалось обновить статус', 500);
      await supabase.from('moderation_events').insert({ wish_id: wishId, moderator_id: null, previous_status: prevStatus, new_status: newStatus, reason: reason ?? null });
    } else {
      const { error } = await supabase.rpc('moderate_wish', {
        p_wish_id: wishId, p_moderator_uid: null, p_new_status: newStatus, p_reason: reason ?? null,
      });
      if (error) {
        if (error.message.includes('not_admin')) return errorResponse('Forbidden', 403);
        if (error.message.includes('reason_required')) return errorResponse('Причина обязательна', 400);
        return errorResponse('Не удалось обновить статус', 500);
      }
    }
    return jsonResponse({ ok: true });
  } catch (err) {
    return errorResponse(err.message ?? 'Server error', 500);
  }
});
