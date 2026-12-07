import { corsHeaders, errorResponse, jsonResponse, createAnonClient } from '../_shared/utils.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  try {
    const supabase = createAnonClient();
    const { data } = await supabase.from('app_settings').select('key, value').eq('key', 'campaign').maybeSingle();
    const cfg = data?.value ?? {};
    const submissionDeadline = cfg.submissionDeadline ?? '2026-12-20T23:59:59+03:00';
    const winnersAnnouncementDate = cfg.winnersAnnouncementDate ?? '2026-12-28T12:00:00+03:00';
    const submissionsEnabled = cfg.submissionsEnabled !== false;
    const now = Date.now();
    const dl = new Date(submissionDeadline).getTime();
    const ann = new Date(winnersAnnouncementDate).getTime();
    let phase = 'submissions_open';
    if (now >= dl && now < ann) phase = 'moderation';
    else if (now >= ann) phase = 'results_published';
    return jsonResponse({ serverNow: now, submissionDeadline, winnersAnnouncementDate, phase, submissionsOpen: submissionsEnabled && phase === 'submissions_open' });
  } catch (err) {
    return errorResponse(err.message ?? 'Server error', 500);
  }
});
