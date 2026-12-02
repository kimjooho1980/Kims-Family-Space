-- ============================================================
--  우리 가족 — Supabase 스키마
--  ------------------------------------------------------------
--  사용법
--   1. https://supabase.com 에서 새 프로젝트를 만듭니다.
--   2. 왼쪽 메뉴의 SQL Editor 를 열고 이 파일 전체를 붙여 넣은 뒤 RUN.
--   3. Project Settings → API 에서 Project URL 과 anon public key 를 복사해
--      js/config.js 의 SUPABASE_URL / SUPABASE_ANON_KEY 에 넣습니다.
--
--  테이블 이름과 컬럼 이름은 js/store.js 가 사용하는 이름과 같습니다.
--  (바꾸면 앱도 같이 고쳐야 합니다.)
-- ============================================================

create extension if not exists pgcrypto;

-- ── 1. 가족 톡 ──────────────────────────────────────────────
-- author : 'dad' | 'mom' | 'hyeonseong' | 'maknae'
-- reactions 예시 : {"❤️":["mom","dad"], "👍":["hyeonseong"]}
create table if not exists public.family_messages (
  id          uuid primary key default gen_random_uuid(),
  author      text        not null,
  body        text        not null check (char_length(body) between 1 and 2000),
  reactions   jsonb       not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists family_messages_created_idx
  on public.family_messages (created_at);

-- ── 2. 날짜별 학교·가족 일정 ────────────────────────────────
-- member : 'dad' | 'mom' | 'hyeonseong' | 'maknae' | 'family'
-- kind   : 'school' | 'study' | 'home' | 'family'
create table if not exists public.family_events (
  id          uuid primary key default gen_random_uuid(),
  title       text        not null,
  event_date  date        not null,
  event_time  text        not null default '',   -- 'HH:MM' (비어 있으면 종일)
  member      text        not null default 'family',
  kind        text        not null default 'family',
  memo        text        not null default '',
  done        boolean     not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists family_events_date_idx
  on public.family_events (event_date);

-- ── 3. 우리 위시보드 ────────────────────────────────────────
-- category : 'food' | 'place' | 'thing'
-- likes    예시 : ["mom","hyeonseong"]
-- comments 예시 : [{"id":"...","author":"dad","text":"좋아!","created_at":"2026-12-02T09:00:00Z"}]
create table if not exists public.family_wishes (
  id          uuid primary key default gen_random_uuid(),
  category    text        not null check (category in ('food', 'place', 'thing')),
  title       text        not null,
  description text        not null default '',
  author      text        not null,
  likes       jsonb       not null default '[]'::jsonb,
  comments    jsonb       not null default '[]'::jsonb,
  done        boolean     not null default false,
  created_at  timestamptz not null default now()
);

-- ── 4. 중요 공지 ────────────────────────────────────────────
create table if not exists public.family_notices (
  id          uuid primary key default gen_random_uuid(),
  title       text        not null,
  body        text        not null default '',
  author      text        not null,
  pinned      boolean     not null default false,
  created_at  timestamptz not null default now()
);

-- ── 5. 가족 한줄 상태 ───────────────────────────────────────
create table if not exists public.family_status (
  id          uuid primary key default gen_random_uuid(),
  member      text        not null,
  status_text text        not null default '',
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

-- ── 6. 주간 학원·학교 시간표 ────────────────────────────────
-- day_of_week : 1=월 … 7=일
create table if not exists public.family_academy (
  id          uuid primary key default gen_random_uuid(),
  member      text        not null,
  day_of_week smallint    not null check (day_of_week between 1 and 7),
  subject     text        not null,
  start_time  text        not null,              -- 'HH:MM'
  end_time    text        not null,              -- 'HH:MM'
  place       text        not null default '',
  created_at  timestamptz not null default now()
);

-- ── 7. 웹 푸시 구독 (기기별) ────────────────────────────────
-- endpoint 가 기기를 구분하는 열쇠입니다 (같은 기기에서 다시 켜면 한 줄만).
create table if not exists public.family_push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  endpoint    text        not null unique,
  p256dh      text        not null,
  auth        text        not null,
  member      text        not null default 'family',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists family_push_subscriptions_member_idx
  on public.family_push_subscriptions (member);

-- ============================================================
--  RLS (행 수준 보안)
--  ------------------------------------------------------------
--  앱은 anon key 하나로 접근합니다. 아래 정책은 "가족 암호를 아는 사람"
--  이 아니라 "이 앱의 anon key를 가진 요청"에게 열어 주는 설정입니다.
--  GitHub Pages에 올라간 anon key는 공개되므로, 이는 자물쇠라기보다
--  주소를 아는 사람만 들어오는 작은 문에 가깝습니다.
--  정말 감추고 싶은 내용이라면 README의 "더 안전하게" 항목을 보세요.
-- ============================================================
alter table public.family_messages enable row level security;
alter table public.family_events   enable row level security;
alter table public.family_wishes   enable row level security;
alter table public.family_notices  enable row level security;
alter table public.family_status   enable row level security;
alter table public.family_academy  enable row level security;
alter table public.family_push_subscriptions enable row level security;

drop policy if exists "family_all_messages" on public.family_messages;
drop policy if exists "family_all_events"   on public.family_events;
drop policy if exists "family_all_wishes"   on public.family_wishes;
drop policy if exists "family_all_notices"  on public.family_notices;
drop policy if exists "family_all_status"   on public.family_status;
drop policy if exists "family_all_academy"  on public.family_academy;
drop policy if exists "family_all_push_subscriptions" on public.family_push_subscriptions;

create policy "family_all_messages" on public.family_messages
  for all to anon using (true) with check (true);
create policy "family_all_events" on public.family_events
  for all to anon using (true) with check (true);
create policy "family_all_wishes" on public.family_wishes
  for all to anon using (true) with check (true);
create policy "family_all_notices" on public.family_notices
  for all to anon using (true) with check (true);
create policy "family_all_status" on public.family_status
  for all to anon using (true) with check (true);
create policy "family_all_academy" on public.family_academy
  for all to anon using (true) with check (true);
create policy "family_all_push_subscriptions" on public.family_push_subscriptions
  for all to anon using (true) with check (true);

-- anon 역할에 테이블 접근 권한 부여 (위 RLS 정책과 함께 동작합니다)
grant usage on schema public to anon;
grant select, insert, update, delete on public.family_messages to anon;
grant select, insert, update, delete on public.family_events   to anon;
grant select, insert, update, delete on public.family_wishes   to anon;
grant select, insert, update, delete on public.family_notices  to anon;
grant select, insert, update, delete on public.family_status   to anon;
grant select, insert, update, delete on public.family_academy  to anon;
grant select, insert, update, delete on public.family_push_subscriptions to anon;

-- ── (선택) 더 안전하게: 로그인한 가족만 접근 ────────────────
-- Supabase Authentication 에서 가족 이메일 계정을 만든 뒤,
-- 아래처럼 anon 정책을 지우고 authenticated 정책으로 바꾸면
-- anon key만으로는 데이터에 접근할 수 없습니다.
-- (앱에도 로그인 화면이 필요해집니다.)
--
-- drop policy "family_all_messages" on public.family_messages;
-- create policy "auth_all_messages" on public.family_messages
--   for all to authenticated using (true) with check (true);
-- ... 나머지 테이블도 같은 방식으로.

-- ── (선택) 실시간 구독을 쓰고 싶다면 ────────────────────────
-- 이 앱은 5초 폴링을 쓰기 때문에 필요 없습니다. 참고만 하세요.
-- alter publication supabase_realtime add table public.family_messages;
-- alter publication supabase_realtime add table public.family_wishes;


-- 초기 샘플 데이터 넣기 (선택)
insert into public.family_notices (title, body, author, pinned)
values ('✈️ 12월 도쿄 여행 준비', '여권 유효기간 확인하고 12/20까지 짐 싸기! 비행기표랑 일정은 아빠가 챙길게.', 'dad', true)
on conflict do nothing;

insert into public.family_academy (member, day_of_week, subject, start_time, end_time, place) values
  ('maknae', 1, '태권도', '15:00', '15:50', '잠원 태권도장'),
  ('hyeonseong', 1, '수학', '19:00', '21:00', '잠원 수학학원'),
  ('maknae', 2, '피아노', '16:00', '16:50', '반포 음악학원'),
  ('hyeonseong', 2, '영어', '18:30', '20:30', '반포 영어학원'),
  ('maknae', 3, '태권도', '15:00', '15:50', '잠원 태권도장'),
  ('hyeonseong', 3, '수학', '19:00', '21:00', '잠원 수학학원'),
  ('maknae', 4, '피아노', '16:00', '16:50', '반포 음악학원'),
  ('hyeonseong', 4, '영어', '18:30', '20:30', '반포 영어학원')
on conflict do nothing;

insert into public.family_wishes (category, title, description, author, likes, comments) values
  ('food', '신세계 강남 치폴레 포장 🌯', '치킨 보울에 퀘사디아 조합으로 먹고 싶어요!', 'dad', '["mom","hyeonseong"]'::jsonb, '[{"id":"c1","author":"mom","text":"완전 찬성!","created_at":"2026-12-02T10:00:00Z"}]'::jsonb),
  ('place', '주말 서오릉 단풍/산책 🍂', '날씨 좋을 때 다 같이 걷다 오면 좋을 것 같아요.', 'mom', '["dad"]'::jsonb, '[]'::jsonb),
  ('thing', '도쿄 디즈니 티켓 확인 🎢', '기말고사 끝나면 바로 갈 수 있게 미리 체크해요!', 'hyeonseong', '["dad","mom","maknae"]'::jsonb, '[]'::jsonb)
on conflict do nothing;

insert into public.family_messages (author, body, reactions) values
  ('dad', '우리 가족 전용 앱 완성! 앞으로 일정이나 먹고 싶은 거 여기서 편하게 공유하자 ㅎㅎ', '{"❤️":["mom","hyeonseong"]}'::jsonb),
  ('mom', '우와 너무 예쁘다! 잘 쓸게요 ❤️', '{"👍":["dad"]}'::jsonb);
