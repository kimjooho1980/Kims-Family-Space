/* ============================================================
   우리 가족 — 데이터 저장소
   ------------------------------------------------------------
   모드 1) Supabase : CONFIG에 URL/KEY가 있으면 REST API(/rest/v1)만 fetch로 사용.
                      (supabase-js 같은 외부 스크립트 불필요)
   모드 2) 데모    : CONFIG가 비어 있으면 localStorage에 저장 + 샘플 데이터 주입.
   두 모드의 테이블/필드 이름은 supabase_schema.sql 과 동일합니다.
   ============================================================ */
(function () {
  'use strict';

  const CFG = window.FAMILY_HUB_CONFIG || {};
  const TABLE_PREFIX = 'family_';
  const LOCAL_KEY = 'familyhub.db.v1';
  const TABLES = ['messages', 'events', 'wishes', 'notices', 'status', 'academy'];

  const SB_URL = String(CFG.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const SB_KEY = String(CFG.SUPABASE_ANON_KEY || '').trim();
  const MODE = SB_URL && SB_KEY ? 'supabase' : 'local';

  /* ---------- 공통 유틸 ---------- */
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  /* ---------- 데모 샘플 데이터 ---------- */
  function seedData() {
    const now = new Date();
    const at = (dayOffset, h, m) => {
      const d = new Date(now);
      d.setDate(d.getDate() + dayOffset);
      d.setHours(h, m, 0, 0);
      return d.toISOString();
    };
    const day = (n) => {
      const d = new Date(now);
      d.setDate(d.getDate() + n);
      return ymd(d);
    };

    const messages = [
      { id: 'm1', author: 'mom', body: '다들 저녁 뭐 먹고 싶어? 😊', reactions: { '❤️': ['dad'] }, created_at: at(-1, 18, 5) },
      { id: 'm2', author: 'hyeonseong', body: '저는 치킨이요 🍗', reactions: { '😂': ['dad', 'maknae'] }, created_at: at(-1, 18, 7) },
      { id: 'm3', author: 'maknae', body: '저도 치킨!! 🙋‍♀️', reactions: {}, created_at: at(-1, 18, 8) },
      { id: 'm4', author: 'dad', body: 'ㅋㅋㅋ 만장일치네. 퇴근하고 사 갈게 🚌', reactions: { '👍': ['mom', 'hyeonseong', 'maknae'] }, created_at: at(-1, 18, 20) },
      { id: 'm5', author: 'mom', body: '오늘은 김치찌개 끓였어~ 치킨은 주말에 먹자!', reactions: {}, created_at: at(-1, 18, 31) },
      { id: 'm6', author: 'maknae', body: '네... 🥲', reactions: { '😂': ['dad', 'hyeonseong'] }, created_at: at(-1, 18, 33) },
      { id: 'm7', author: 'dad', body: '좋은 아침! 오늘도 화이팅 💪', reactions: { '❤️': ['mom'] }, created_at: at(0, 7, 20) },
      { id: 'm8', author: 'hyeonseong', body: '수학 정기테스트 있는 날이에요 ㄷㄷ', reactions: { '👍': ['dad', 'mom'] }, created_at: at(0, 7, 42) },
      { id: 'm9', author: 'mom', body: '현성아 긴장하지 말고 잘하고 와~ 응원할게 💚', reactions: {}, created_at: at(0, 8, 5) },
      { id: 'm10', author: 'maknae', body: '저 피아노 숙제 다 했어요 ✨', reactions: { '❤️': ['mom', 'dad'] }, created_at: at(0, 8, 30) },
      { id: 'm11', author: 'dad', body: '우리 막내 최고 👍', reactions: {}, created_at: at(0, 9, 10) }
    ];

    const events = [
      { id: 'e1', title: '현성 수학 정기테스트', event_date: day(0), event_time: '19:00', member: 'hyeonseong', kind: 'study', memo: '학원 9시까지', done: false, created_at: at(-3, 9, 0) },
      { id: 'e2', title: '막내 받아쓰기 숙제 확인', event_date: day(0), event_time: '20:30', member: 'maknae', kind: 'home', memo: '', done: true, created_at: at(-1, 9, 0) },
      { id: 'e3', title: '막내 피아노 발표회', event_date: day(3), event_time: '15:00', member: 'maknae', kind: 'school', memo: '반포문화센터 3층', done: false, created_at: at(-4, 10, 0) },
      { id: 'e4', title: '가족 외식 — 치폴레', event_date: day(5), event_time: '12:00', member: 'family', kind: 'family', memo: '신세계 강남점', done: false, created_at: at(-2, 20, 0) },
      { id: 'e5', title: '현성 과학 수행평가', event_date: day(8), event_time: '09:00', member: 'hyeonseong', kind: 'school', memo: '', done: false, created_at: at(-1, 11, 0) },
      { id: 'e6', title: '도쿄 여행 출발 ✈️', event_date: day(22), event_time: '08:30', member: 'family', kind: 'family', memo: '김포공항 3시간 전 도착', done: false, created_at: at(-6, 21, 0) }
    ];

    const wishes = [
      {
        id: 'w1', category: 'food', title: '치폴레 부리토 볼 또 먹기',
        description: '신세계 강남점! 이번 주말에 가면 좋겠다 🌯',
        author: 'dad', likes: ['mom', 'hyeonseong'],
        comments: [{ id: 'c1', author: 'mom', text: '나도 먹고 싶어 😋', created_at: at(-3, 20, 30) }],
        done: false, created_at: at(-4, 20, 0)
      },
      {
        id: 'w2', category: 'food', title: '엄마표 김치찌개 한 번 더',
        description: '지난주에 먹은 그 맛! 라면 사리도 넣어서 🍜',
        author: 'maknae', likes: ['dad'], comments: [],
        done: false, created_at: at(-2, 19, 10)
      },
      {
        id: 'w3', category: 'place', title: '이번 주말 한강 나들이',
        description: '자전거 타고 라면 먹기 🍜 날씨 좋으면 가자!',
        author: 'mom', likes: ['dad', 'hyeonseong', 'maknae'],
        comments: [{ id: 'c2', author: 'hyeonseong', text: '저 자전거 빌려서 탈래요', created_at: at(-1, 21, 0) }],
        done: false, created_at: at(-3, 9, 0)
      },
      {
        id: 'w4', category: 'place', title: '도쿄 디즈니랜드',
        description: '12월 여행에서 꼭! 퍼레이드 보고 싶어 🎠',
        author: 'maknae', likes: ['mom', 'hyeonseong'], comments: [],
        done: false, created_at: at(-5, 20, 0)
      },
      {
        id: 'w5', category: 'thing', title: '현성 새 농구화',
        description: '농구 동아리 들어갔으니 이제 진짜 필요해요 👟',
        author: 'hyeonseong', likes: ['dad'], comments: [],
        done: false, created_at: at(-6, 18, 0)
      },
      {
        id: 'w6', category: 'thing', title: '가족 영화의 밤',
        description: '거실에 돗자리 펴고 팝콘 먹으면서 🍿',
        author: 'dad', likes: ['mom', 'hyeonseong', 'maknae'],
        comments: [{ id: 'c3', author: 'maknae', text: '저는 애니메이션 볼래요!', created_at: at(-8, 19, 0) }],
        done: true, created_at: at(-10, 19, 0)
      }
    ];

    const notices = [
      { id: 'n1', title: '✈️ 12월 도쿄 여행 준비', body: '12/24 출발! 여권 유효기간 확인하고 12/20까지 짐 싸기. 항공권은 아빠가 출력해 둘게.', author: 'dad', pinned: true, created_at: at(-2, 21, 10) },
      { id: 'n2', title: '🎹 막내 피아노 발표회', body: '12월 12일 오후 3시, 반포문화센터. 가족 모두 참석 가능한지 알려 줘!', author: 'mom', pinned: false, created_at: at(-3, 10, 0) },
      { id: 'n3', title: '🚌 이번 주 아빠 야근', body: '화·목요일은 조금 늦어요. 저녁 먼저 먹고 있어~', author: 'dad', pinned: false, created_at: at(-1, 9, 0) }
    ];

    const status = [
      { id: 's1', member: 'dad', status_text: '오늘 퇴근이 조금 늦어요 🚌', updated_at: at(0, 7, 15) },
      { id: 's2', member: 'mom', status_text: '저녁에 김치찌개 끓이는 중 🍲', updated_at: at(0, 17, 40) },
      { id: 's3', member: 'hyeonseong', status_text: '수학 시험 대비 중 📚', updated_at: at(0, 8, 20) },
      { id: 's4', member: 'maknae', status_text: '피아노 연습 완료! 🎹', updated_at: at(0, 16, 5) }
    ];

    const academy = [
      { id: 'a1', member: 'hyeonseong', day_of_week: 1, subject: '수학', start_time: '19:00', end_time: '21:00', place: '잠원 수학학원', created_at: at(-20, 9, 0) },
      { id: 'a2', member: 'hyeonseong', day_of_week: 2, subject: '영어', start_time: '18:30', end_time: '20:30', place: '반포 영어학원', created_at: at(-20, 9, 0) },
      { id: 'a3', member: 'hyeonseong', day_of_week: 3, subject: '수학', start_time: '19:00', end_time: '21:00', place: '잠원 수학학원', created_at: at(-20, 9, 0) },
      { id: 'a4', member: 'hyeonseong', day_of_week: 4, subject: '영어', start_time: '18:30', end_time: '20:30', place: '반포 영어학원', created_at: at(-20, 9, 0) },
      { id: 'a5', member: 'hyeonseong', day_of_week: 5, subject: '수학', start_time: '19:00', end_time: '21:00', place: '잠원 수학학원', created_at: at(-20, 9, 0) },
      { id: 'a6', member: 'hyeonseong', day_of_week: 6, subject: '과학', start_time: '10:00', end_time: '12:00', place: '잠원 과학관', created_at: at(-20, 9, 0) },
      { id: 'a7', member: 'maknae', day_of_week: 1, subject: '태권도', start_time: '15:00', end_time: '15:50', place: '잠원 태권도장', created_at: at(-20, 9, 0) },
      { id: 'a8', member: 'maknae', day_of_week: 2, subject: '피아노', start_time: '16:00', end_time: '16:50', place: '반포 음악학원', created_at: at(-20, 9, 0) },
      { id: 'a9', member: 'maknae', day_of_week: 3, subject: '태권도', start_time: '15:00', end_time: '15:50', place: '잠원 태권도장', created_at: at(-20, 9, 0) },
      { id: 'a10', member: 'maknae', day_of_week: 4, subject: '피아노', start_time: '16:00', end_time: '16:50', place: '반포 음악학원', created_at: at(-20, 9, 0) },
      { id: 'a11', member: 'maknae', day_of_week: 6, subject: '발레', start_time: '10:30', end_time: '11:30', place: '반포 문화센터', created_at: at(-20, 9, 0) },
      { id: 'a12', member: 'family', day_of_week: 6, subject: '가족 영화의 밤', start_time: '19:30', end_time: '21:30', place: '우리 집 거실', created_at: at(-20, 9, 0) },
      { id: 'a13', member: 'family', day_of_week: 7, subject: '가족 산책', start_time: '11:00', end_time: '12:00', place: '한강공원', created_at: at(-20, 9, 0) }
    ];

    return { messages, events, wishes, notices, status, academy };
  }

  /* ---------- localStorage 처리 ---------- */
  let cache = null;

  function emptyDb() {
    const db = {};
    TABLES.forEach((t) => { db[t] = []; });
    return db;
  }
  function readDb() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const db = emptyDb();
        TABLES.forEach((t) => { if (Array.isArray(parsed[t])) db[t] = parsed[t]; });
        cache = db;
        return db;
      }
    } catch (e) { /* 손상된 값은 새로 시드 */ }
    cache = seedData();
    writeDb(cache);
    return cache;
  }
  function writeDb(db) {
    cache = db;
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(db)); } catch (e) { /* 저장 공간 부족 등 */ }
  }

  /* ---------- Supabase REST ---------- */
  async function sb(path, options) {
    const opts = options || {};
    const headers = Object.assign({
      apikey: SB_KEY,
      Authorization: 'Bearer ' + SB_KEY,
      'Content-Type': 'application/json'
    }, opts.headers || {});
    const res = await fetch(SB_URL + '/rest/v1/' + path, Object.assign({}, opts, { headers }));
    if (!res.ok) {
      let detail = '';
      try { detail = await res.text(); } catch (e) { /* ignore */ }
      throw new Error('Supabase ' + res.status + ' ' + detail);
    }
    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  /* ---------- 공개 API ---------- */
  const Store = {
    mode: MODE,
    error: null,
    TABLES: TABLES,
    uid: uid,

    async init() {
      if (this.mode === 'local') { readDb(); return; }
      await this.list('messages');
    },

    /* Supabase에 연결했지만 테이블이 없거나 요청이 실패하면
       이 기기의 데모 데이터로 계속 쓸 수 있게 전환합니다. */
    useLocalFallback(err) {
      this.error = String((err && err.message) || err || '');
      this.mode = 'local';
      readDb();
    },

    async list(table) {
      if (this.mode === 'supabase') {
        const rows = await sb(TABLE_PREFIX + table + '?select=*');
        return Array.isArray(rows) ? rows : [];
      }
      const db = readDb();
      return (toArray(db[table])).slice();
    },

    async insert(table, row) {
      if (this.mode === 'supabase') {
        const rows = await sb(TABLE_PREFIX + table, {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify(row)
        });
        return Array.isArray(rows) ? rows[0] : rows;
      }
      const db = readDb();
      const full = Object.assign({}, row);
      if (!full.id) full.id = uid();
      if (!full.created_at) full.created_at = new Date().toISOString();
      if (!Array.isArray(db[table])) db[table] = [];
      db[table].push(full);
      writeDb(db);
      return full;
    },

    async update(table, id, patch) {
      if (this.mode === 'supabase') {
        const rows = await sb(TABLE_PREFIX + table + '?id=eq.' + encodeURIComponent(id), {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify(patch)
        });
        return Array.isArray(rows) ? rows[0] : rows;
      }
      const db = readDb();
      const list = toArray(db[table]);
      const i = list.findIndex((x) => String(x.id) === String(id));
      if (i >= 0) {
        list[i] = Object.assign({}, list[i], patch);
        db[table] = list;
        writeDb(db);
        return list[i];
      }
      return null;
    },

    async remove(table, id) {
      if (this.mode === 'supabase') {
        await sb(TABLE_PREFIX + table + '?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
        return true;
      }
      const db = readDb();
      db[table] = toArray(db[table]).filter((x) => String(x.id) !== String(id));
      writeDb(db);
      return true;
    },

    /* ---------- 웹 푸시 구독 (family_push_subscriptions) ---------- */
    /* endpoint 기준 upsert — 같은 기기에서 다시 켜면 한 줄만 남습니다. */
    async savePushSubscription(sub) {
      if (this.mode !== 'supabase') return null;
      const row = {
        endpoint: sub.endpoint,
        p256dh: sub.p256dh,
        auth: sub.auth,
        member: sub.member || 'family',
        updated_at: new Date().toISOString()
      };
      const rows = await sb('family_push_subscriptions?on_conflict=endpoint', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(row)
      });
      return Array.isArray(rows) ? rows[0] : rows;
    },

    async deletePushSubscription(endpoint) {
      if (this.mode !== 'supabase') return false;
      await sb('family_push_subscriptions?endpoint=eq.' + encodeURIComponent(endpoint), { method: 'DELETE' });
      return true;
    },

    async listPushSubscriptions() {
      if (this.mode !== 'supabase') return [];
      const rows = await sb('family_push_subscriptions?select=*');
      return Array.isArray(rows) ? rows : [];
    },

    /* 데모 데이터를 처음 상태로 되돌립니다(로컬 모드 전용). */
    resetLocal() {
      localStorage.removeItem(LOCAL_KEY);
      cache = null;
      readDb();
    }
  };

  function toArray(v) { return Array.isArray(v) ? v : []; }

  window.FamilyStore = Store;
})();
