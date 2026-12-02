// ============================================================
//  우리 가족 — 웹 푸시 발송 Edge Function
//  ------------------------------------------------------------
//  앱에서 글(톡·공지·일정·위시)이 올라오면 이 함수가 불려
//  다른 가족들의 기기로 웹 푸시를 보내고, 아이폰 홈 화면 아이콘
//  배지(setAppBadge)까지 함께 올립니다.
//
//  필요한 비밀값 (Supabase → Edge Functions → Secrets)
//    VAPID_PUBLIC_KEY   — js/config.js 의 값과 같습니다
//    VAPID_PRIVATE_KEY  — .vapid.json 의 privateKey (절대 공개 금지)
//    VAPID_SUBJECT      — (선택) mailto:... 기본값 kimjooho1980@gmail.com
//  SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 는 Supabase가 자동으로 넣어 줍니다.
//
//  배포:  supabase functions deploy send-push --no-verify-jwt
// ============================================================

import webpush from 'npm:web-push@3.6.7';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400'
};

const DEFAULT_URL = 'https://kimjooho1980.github.io/Kims-Family-Space/';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' }
  });
}

type SubscriptionRow = {
  endpoint: string;
  p256dh: string;
  auth: string;
  member?: string | null;
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const vapidPublic = Deno.env.get('VAPID_PUBLIC_KEY') || '';
  const vapidPrivate = Deno.env.get('VAPID_PRIVATE_KEY') || '';
  const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:kimjooho1980@gmail.com';

  if (!supabaseUrl || !serviceKey) return json({ ok: false, error: 'server_not_configured' }, 500);
  if (!vapidPublic || !vapidPrivate) return json({ ok: false, error: 'vapid_keys_missing' }, 500);

  let payload: Record<string, unknown> = {};
  try {
    payload = await req.json();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const title = String(payload.title || '우리 가족');
  const body = String(payload.body || '새 소식이 도착했어요.');
  const tag = String(payload.tag || 'family-hub');
  const url = String(payload.url || DEFAULT_URL);
  const badge = Number(payload.badge) || 1;
  const senderMember = payload.senderMember ? String(payload.senderMember) : '';

  try {
    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
  } catch (err) {
    console.error('vapid setup failed', err);
    return json({ ok: false, error: 'vapid_invalid' }, 500);
  }

  // 1) 구독 목록
  const listRes = await fetch(`${supabaseUrl}/rest/v1/family_push_subscriptions?select=*`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }
  });
  if (!listRes.ok) {
    const detail = await listRes.text();
    console.error('subscription query failed', listRes.status, detail);
    return json({ ok: false, error: 'query_failed', status: listRes.status }, 500);
  }
  const rows = (await listRes.json()) as SubscriptionRow[];

  // 2) 보낸 사람 기기는 빼고 나머지에게
  const targets = (Array.isArray(rows) ? rows : [])
    .filter((r) => r && r.endpoint && r.p256dh && r.auth)
    .filter((r) => !senderMember || r.member !== senderMember);

  const message = JSON.stringify({
    title,
    body,
    badge,
    tag,
    url
  });

  let sent = 0;
  const expired: string[] = [];
  const failed: Array<{ status?: number; message?: string }> = [];

  await Promise.all(targets.map(async (row) => {
    const subscription = {
      endpoint: row.endpoint,
      keys: { p256dh: row.p256dh, auth: row.auth }
    };
    try {
      await webpush.sendNotification(subscription, message, { TTL: 60 * 60 * 24, urgency: 'high' });
      sent += 1;
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      // 만료·삭제된 구독은 표에서 지웁니다.
      if (status === 404 || status === 410) {
        expired.push(row.endpoint);
        return;
      }
      failed.push({ status, message: (err as Error).message });
      console.error('push failed', status, (err as Error).message);
    }
  }));

  // 3) 만료된 구독 정리
  await Promise.all(expired.map(async (endpoint) => {
    try {
      await fetch(
        `${supabaseUrl}/rest/v1/family_push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`,
        { method: 'DELETE', headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
      );
    } catch (err) {
      console.error('expired subscription cleanup failed', err);
    }
  }));

  return json({
    ok: true,
    total: targets.length,
    sent,
    removed: expired.length,
    failed: failed.length
  });
});
