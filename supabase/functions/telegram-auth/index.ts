import { corsHeaders, errorResponse, jsonResponse, createServiceClient, verifyTelegramInitData, signSessionToken } from '../_shared/utils.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);
  try {
    const { initData, startParam } = await req.json();

    if (!initData) return errorResponse('initData required', 400);
    const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN');
    if (!botToken) return errorResponse('Server not configured', 500);
    const result = verifyTelegramInitData ? await verifyTelegramInitData(initData, botToken) : { valid: false };
    if (!result.valid) return errorResponse('Invalid Telegram signature', 401);
    const user = result.user as { id: number; first_name?: string; username?: string } | undefined;
    if (!user?.id) return errorResponse('No user in initData', 400);

    // Разбор start_param: ref_<code>, ext_<id> или источник
    let referredBy: string | null = null;
    let externalUserId: string | null = null;
    let source: string | null = null;
    if (startParam) {
      if (startParam.startsWith('ref_')) referredBy = startParam.slice(4);
      else if (startParam.startsWith('ext_')) externalUserId = startParam.slice(4);
      else source = startParam;
    }

    const supabase = createServiceClient();
    const { data, error } = await supabase.rpc('upsert_telegram_user', {
      p_telegram_id: user.id,
      p_first_name: user.first_name ?? null,
      p_username: user.username ?? null,
      p_start_param: startParam ?? null,
      p_external_user_id: externalUserId,
      p_source: source,
      p_referred_by: referredBy,
    });
    if (error || !data || data.length === 0) return errorResponse('Failed to upsert user', 500);
    const row = data[0];
    const token = await signSessionToken(row.id, row.telegram_id);
    return jsonResponse({
      user: { id: row.id, telegramId: row.telegram_id, firstName: row.first_name, referralCode: row.referral_code, hasActiveWish: row.has_active_wish },
      sessionToken: token,
    });
  } catch (err) {
    return errorResponse(err.message ?? 'Server error', 500);
  }
});
