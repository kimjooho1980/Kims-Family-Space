-- ============================================================
--  우리 가족 — 웹 푸시 구독 테이블
--  ------------------------------------------------------------
--  Supabase SQL Editor 를 열고 이 파일 전체를 붙여 넣고 RUN 하세요.
--  (supabase_schema.sql 을 이미 실행했다면, 이 파일만 따로 실행해도 됩니다.)
--
--  한 기기(브라우저)당 한 줄입니다. endpoint 가 기기를 구분하는 열쇠라
--  같은 기기에서 알림을 다시 켜면 endpoint 기준으로 한 줄만 남습니다(upsert).
-- ============================================================

create extension if not exists pgcrypto;

create table if not exists public.family_push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  endpoint    text        not null unique,      -- PushSubscription.endpoint
  p256dh      text        not null,             -- PushSubscription.keys.p256dh
  auth        text        not null,             -- PushSubscription.keys.auth
  member      text        not null default 'family',  -- dad | mom | hyeonseong | maknae
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists family_push_subscriptions_member_idx
  on public.family_push_subscriptions (member);

-- ── RLS ─────────────────────────────────────────────────────
-- 다른 family_ 테이블과 같은 방식(anon key를 가진 요청에 허용)입니다.
alter table public.family_push_subscriptions enable row level security;

drop policy if exists "family_all_push_subscriptions" on public.family_push_subscriptions;
create policy "family_all_push_subscriptions" on public.family_push_subscriptions
  for all to anon using (true) with check (true);

-- anon 권한: 읽기·등록·해제 (upsert 는 update 권한도 필요합니다)
grant usage on schema public to anon;
grant select, insert, update, delete on public.family_push_subscriptions to anon;

-- ============================================================
--  다음 단계: Edge Function 배포와 비밀값 설정
--  ------------------------------------------------------------
--   1. .vapid.json 의 privateKey → Supabase Secrets 의 VAPID_PRIVATE_KEY
--      js/config.js 의 VAPID_PUBLIC_KEY → VAPID_PUBLIC_KEY
--   2. supabase functions deploy send-push --no-verify-jwt
--  자세한 순서는 README.md 의 "9. 새 글 푸시 알림" 을 보세요.
-- ============================================================
