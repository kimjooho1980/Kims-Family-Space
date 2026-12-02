/* ============================================================
   우리 가족 — 설정 파일
   ------------------------------------------------------------
   1) Supabase를 연결하려면 아래 SUPABASE_URL / SUPABASE_ANON_KEY를 채우세요.
      (Supabase 대시보드 → Project Settings → API 에서 복사)
      값이 비어 있으면 자동으로 "데모 모드(이 기기에만 저장)"로 동작합니다.
   2) 가족 입장 암호(FAMILY_PIN)를 바꾸세요. 빈 문자열("")이면 암호 없이 열립니다.
   3) 이 파일은 GitHub Pages에 공개되므로, anon key는 공개되어도 되는 키입니다.
      (자세한 보안 설명은 README.md 참고)
   ============================================================ */
window.FAMILY_HUB_CONFIG = {
  // ── Supabase (선택) ──────────────────────────────────────
  SUPABASE_URL: 'https://ufppgvjgzbppxwnwhklk.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVmcHBndmpnemJwcHh3bndoa2xrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMDE2NTYsImV4cCI6MjExMTc3NzY1Nn0.k3pznNlLG1UQVH-5qWnLrqLEYFxFhuRdUVaPaM74oQI',

  // ── 가족 입장 암호 ───────────────────────────────────────
  // 기본 암호: 2580 (아래 해시가 그 암호의 SHA-256입니다)
  // 암호를 바꾸려면 터미널에서 아래를 실행해 나온 해시를 붙여 넣으세요.
  //   echo -n "familyhub:새암호" | shasum -a 256
  // FAMILY_PIN_HASH가 비어 있으면 FAMILY_PIN 문자열을 그대로 비교합니다.
  FAMILY_PIN: '',
  FAMILY_PIN_HASH: 'e708a2b1cdcacd71108a7b81ba9f2053f48961cac1007c0f73f90419447e3c6f',
  MEMBER_PIN_HASHES: {
    dad:        'e708a2b1cdcacd71108a7b81ba9f2053f48961cac1007c0f73f90419447e3c6f',
    mom:        'f52fb4adb5575fb53596c4d48b516a97587f4531a932dcffc758ab11e186b489',
    hyeonseong: 'b65c3a9ad160ee8ae2a20480e78a785c3394ad121a4d0814c908b3e7ece68aec',
    maknae:     '1e48e5c630a9c0680570a8cccc236309e94f01dcd7fd17f68c3d33006bbec7e0'
  },

  // ── 새 데이터 확인 주기(ms) — Supabase 모드에서만 동작 ──
  POLL_MS: 5000,

  // ── 웹 푸시 (VAPID 공개키) ──────────────────────────────
  // 공개키는 공개해도 되는 값입니다. 개인키는 .vapid.json에만 있고
  // .gitignore로 제외되며, Supabase Edge Function의 비밀값으로만 씁니다.
  VAPID_PUBLIC_KEY: 'BChC2bqVttg-WXXjkRIpXZn5GhWGovuXgWaVvUhr3W3h3iJc0Q7qvJxyQL6wTAwoKF9Ew_-ZwZnOF2xx321wbsQ',

  // ── 가족 구성원 ──────────────────────────────────────────
  // id는 데이터에 저장되는 값이라 바꾸지 마세요. name만 바꿔도 됩니다.
  MEMBERS: [
    { id: 'dad',        name: '주호', role: '아빠', emoji: '👨', color: '#E86F52', soft: '#FDECE7' },
    { id: 'mom',        name: '은숙', role: '엄마', emoji: '👩', color: '#4F8A73', soft: '#E8F1EC' },
    { id: 'hyeonseong', name: '현성', role: '아들', emoji: '🧑', color: '#C98A1E', soft: '#FDF3DC' },
    { id: 'maknae',     name: '현서', role: '딸',   emoji: '👧', color: '#7C6BC0', soft: '#EFEBFA' }
  ],

  // 가족 전체를 가리키는 표시용 구성원 (설정 화면에는 나오지 않습니다)
  FAMILY: { id: 'family', name: '가족', role: '가족', emoji: '👨‍👩‍👧‍👦', color: '#4F8A73', soft: '#E8F1EC' },

  // ── 위시보드 카테고리 ────────────────────────────────────
  WISH_CATEGORIES: [
    { id: 'food',  emoji: '🍽️', label: '오늘 먹고 싶은 거', short: '먹고 싶은 거', doneLabel: '먹었어요!' },
    { id: 'place', emoji: '🚗', label: '이번 주 가고 싶은 곳', short: '가고 싶은 곳', doneLabel: '다녀왔어요!' },
    { id: 'thing', emoji: '🎯', label: '하고 싶은 거',      short: '하고 싶은 거', doneLabel: '해냈어요!' }
  ]
};
