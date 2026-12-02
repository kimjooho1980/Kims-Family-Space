/* ============================================================
   우리 가족 — 화면/동작
   ============================================================ */
(function () {
  'use strict';

  const CFG = window.FAMILY_HUB_CONFIG;
  const Store = window.FamilyStore;
  const MEMBERS = CFG.MEMBERS;
  const FAMILY = CFG.FAMILY;
  const CATS = CFG.WISH_CATEGORIES;

  const WEEK_FULL = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const WEEK_SHORT = ['일', '월', '화', '수', '목', '금', '토'];
  const KIND_META = {
    school: { label: '학교', color: '#4F8A73' },
    study: { label: '학원', color: '#C98A1E' },
    home: { label: '집', color: '#E86F52' },
    family: { label: '가족', color: '#7C6BC0' }
  };
  const REACTIONS = ['❤️', '👍', '😂'];
  const NAMES_KEY = 'familyhub.names.v1';
  const ME_KEY = 'familyhub.me.v1';
  const UNLOCK_KEY = 'familyhub.unlock.v1';
  const SEEN_KEY = 'familyhub.seen.v1';
  const PUSH_BANNER_KEY = 'familyhub.pushbanner.v1';
  const UNREAD_TABS = ['chat', 'wishes', 'home', 'schedule'];
  const PUSH_LANDING_URL = 'https://kimjooho1980.github.io/Kims-Family-Space/';

  /* ---------------- 상태 ---------------- */
  const urlMember = (function () {
    try {
      const m = new URLSearchParams(window.location.search).get('member');
      const v = validMemberId(m);
      if (v) localStorage.setItem(ME_KEY, v);
      return v;
    } catch (e) { return null; }
  })();
  const now0 = new Date();
  const state = {
    tab: 'home',
    profile: urlMember || validMemberId(localStorage.getItem(ME_KEY)) || 'dad',
    names: readNames(),
    messages: [],
    events: [],
    wishes: [],
    notices: [],
    statuses: [],
    academy: [],
    chatOpen: null,
    draft: '',
    academyView: 'weekly',
    academyFilter: 'all',
    wishFilter: 'food',
    calYear: now0.getFullYear(),
    calMonth: now0.getMonth(),
    selDate: ymd(now0),
    modalKind: null,
    modalWish: null,
    booted: false,
    storageWarning: ''
  };

  /* 알림·배지 상태 (탭별 마지막으로 본 시각은 localStorage에 저장) */
  let seen = readSeen();
  let swReg = null;
  let lastBadge = -1;
  const pushState = { supported: false, permission: 'default', subscribed: false, busy: false, msg: '' };

  /* ---------------- 유틸 ---------------- */
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.prototype.slice.call(document.querySelectorAll(sel));

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayISO() { return ymd(new Date()); }
  function parseYmd(s) {
    const p = String(s || '').split('-').map(Number);
    return new Date(p[0] || 1970, (p[1] || 1) - 1, p[2] || 1);
  }
  function readNames() {
    try { return JSON.parse(localStorage.getItem(NAMES_KEY)) || {}; } catch (e) { return {}; }
  }
  function validMemberId(id) {
    return MEMBERS.some((m) => m.id === id) ? id : '';
  }
  function member(id) {
    if (!id) return MEMBERS[0];
    if (id === FAMILY.id) return FAMILY;
    const base = MEMBERS.filter((m) => m.id === id)[0] || { id: id, name: id, role: '', emoji: '🙂', color: '#9A9086', soft: '#F1ECE4' };
    return Object.assign({}, base, { name: state.names[base.id] || base.name });
  }
  function memberName(id) { return member(id).name; }
  function allMembers() { return MEMBERS.map((m) => member(m.id)); }
  function catOf(id) {
    return CATS.filter((c) => c.id === id)[0] || CATS[0];
  }
  function avatar(m, extra) {
    return '<span class="avatar ' + (extra || '') + '" style="--c:' + m.color + ';--bg:' + m.soft + '">' + m.emoji + '</span>';
  }
  function josaY(name) {
    const last = String(name || '').trim().slice(-1);
    const code = last.charCodeAt(0);
    if (!code || code < 0xac00 || code > 0xd7a3) return '야';
    return (code - 0xac00) % 28 === 0 ? '야' : '아';
  }
  function address(m) {
    if (m.id === 'dad' || m.id === 'mom') return m.name + ' 님';
    return m.name + josaY(m.name);
  }
  function fmtTime(t) {
    if (!t) return '';
    const p = String(t).split(':');
    const h = Number(p[0]);
    const mi = Number(p[1] || 0);
    if (isNaN(h)) return String(t);
    const ampm = h < 12 ? '오전' : '오후';
    const hh = h % 12 === 0 ? 12 : h % 12;
    return ampm + ' ' + hh + ':' + pad2(mi);
  }
  function fmtClock(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return fmtTime(pad2(d.getHours()) + ':' + pad2(d.getMinutes()));
  }
  function fmtDayLabel(key) {
    const d = parseYmd(key);
    const label = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WEEK_FULL[d.getDay()];
    if (key === todayISO()) return '오늘 · ' + label;
    return label;
  }
  function relDay(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const diff = Math.round((parseYmd(todayISO()) - parseYmd(ymd(d))) / 86400000);
    if (diff === 0) return '오늘';
    if (diff === 1) return '어제';
    if (diff > 1 && diff < 7) return diff + '일 전';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }
  function dateLabel(iso) {
    const d = parseYmd(iso);
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WEEK_SHORT[d.getDay()] + ')';
  }
  function normalizeReactions(r) {
    if (!r) return {};
    if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { return {}; } }
    if (typeof r !== 'object') return {};
    const out = {};
    Object.keys(r).forEach((k) => {
      const v = r[k];
      if (Array.isArray(v) && v.length) out[k] = v.slice();
    });
    return out;
  }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function todayDayNumber() { const d = new Date().getDay(); return d === 0 ? 7 : d; }
  function greeting() {
    const h = new Date().getHours();
    if (h >= 5 && h < 10) return { word: '좋은 아침이에요', emoji: '☀️' };
    if (h >= 10 && h < 12) return { word: '상쾌한 오전이에요', emoji: '🌤️' };
    if (h >= 12 && h < 17) return { word: '좋은 오후예요', emoji: '🌤️' };
    if (h >= 17 && h < 22) return { word: '좋은 저녁이에요', emoji: '🌙' };
    return { word: '늦은 밤이에요', emoji: '🌙' };
  }
  function heroLine() {
    const lines = [
      '오늘도 우리 가족이 함께라서 든든해요 🌿',
      '작은 이야기도 가족과 나누면 커져요 🧡',
      '서로에게 다정한 하루 보내요 ☀️',
      '우리 집에 웃음이 가득한 하루였으면 좋겠어요 🏡'
    ];
    return lines[new Date().getDate() % lines.length];
  }
  function toast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => t.classList.remove('show'), 2000);
  }
  function emptyState(emoji, title, sub) {
    return '<div class="empty"><span class="empty-emoji">' + emoji + '</span><strong>' + esc(title) + '</strong>' +
      (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>';
  }

  /* ---------------- 시작 ---------------- */
  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    const gateForm = $('#gateForm');
    if (gateForm) gateForm.addEventListener('submit', onGateSubmit);
    setupViewportFix();

    /* 푸시 알림을 받으려면 서비스 워커가 먼저 살아 있어야 합니다. */
    if (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      registerSW();
    }

    if (await isUnlocked()) {
      $('#gate').hidden = true;
      $('#app').hidden = false;
      await boot();
    } else {
      $('#gate').hidden = false;
      $('#app').hidden = true;
      setTimeout(() => { const el = $('#pinInput'); if (el) el.focus(); }, 300);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('#modalRoot').classList.contains('open')) closeModal();
    });
  }

  /* iOS 키보드가 올라오면 입력창이 가려지지 않도록 위치를 올립니다. */
  function setupViewportFix() {
    const vv = window.visualViewport;
    if (!vv) return;
    const apply = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty('--kb', kb > 80 ? kb + 'px' : '0px');
      if (state.tab === 'chat' && document.activeElement && document.activeElement.id === 'chatInput') {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'auto' });
      }
    };
    vv.addEventListener('resize', apply);
    vv.addEventListener('scroll', apply);
  }

  function pinHash(pin) {
    const text = 'familyhub:' + pin;
    try {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then((buf) => {
        return Array.prototype.map.call(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
      });
    } catch (e) {
      return Promise.resolve('plain:' + pin);
    }
  }
  function matchMemberByHash(h) {
    if (!h) return null;
    const map = CFG.MEMBER_PIN_HASHES;
    if (map) {
      for (const k of Object.keys(map)) {
        if (map[k] === h && validMemberId(k)) return k;
      }
      return null;
    }
    return null;
  }
  async function isUnlocked() {
    if (CFG.MEMBER_PIN_HASHES) {
      const saved = localStorage.getItem(UNLOCK_KEY);
      const m = matchMemberByHash(saved);
      if (!m) return false;
      state.profile = m;
      try { localStorage.setItem(ME_KEY, m); } catch (e2) { /* 무시 */ }
      return true;
    }
    if (!CFG.FAMILY_PIN_HASH && !CFG.FAMILY_PIN) return true;
    const saved = localStorage.getItem(UNLOCK_KEY);
    if (!saved) return false;
    const expected = CFG.FAMILY_PIN_HASH || await pinHash(String(CFG.FAMILY_PIN));
    return saved === expected;
  }
  async function verifyPin(pin) {
    const h = await pinHash(pin);
    if (CFG.MEMBER_PIN_HASHES) return matchMemberByHash(h);
    if (CFG.FAMILY_PIN_HASH) return h === CFG.FAMILY_PIN_HASH ? state.profile : null;
    if (CFG.FAMILY_PIN) return pin === String(CFG.FAMILY_PIN) ? state.profile : null;
    return state.profile;
  }
  async function onGateSubmit(e) {
    e.preventDefault();
    const input = $('#pinInput');
    const err = $('#gateErr');
    const pin = (input.value || '').trim();
    if (!pin) return;
    const matched = await verifyPin(pin);
    if (matched) {
      const h = await pinHash(pin);
      state.profile = matched;
      try {
        localStorage.setItem(UNLOCK_KEY, h);
        localStorage.setItem(ME_KEY, matched);
      } catch (e2) { /* 무시 */ }
      err.hidden = true;
      $('#gate').hidden = true;
      $('#app').hidden = false;
      input.value = '';
      await boot();
    } else {
      err.hidden = false;
      input.value = '';
      const card = document.querySelector('.gate-card');
      if (card) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); }
    }
  }

  async function boot() {
    if (state.booted) { render(); return; }
    state.booted = true;
    try {
      await Store.init();
      await loadAll();
    } catch (e) {
      console.error(e);
      if (Store.mode === 'supabase') {
        Store.useLocalFallback(e);
        state.storageWarning = Store.error || 'Supabase에 연결하지 못했어요.';
        try { await loadAll(); } catch (e2) { console.error(e2); }
      } else {
        toast('데이터를 불러오지 못했어요.');
      }
    }
    render();
    startPolling();
  }

  async function loadAll() {
    const rows = await Promise.all(Store.TABLES.map((t) => Store.list(t)));
    state.messages = rows[0].slice().sort(byCreatedAsc);
    state.events = rows[1].slice();
    state.wishes = rows[2].slice();
    state.notices = rows[3].slice();
    state.statuses = rows[4].slice();
    state.academy = rows[5].slice();
  }
  function byCreatedAsc(a, b) { return new Date(a.created_at || 0) - new Date(b.created_at || 0); }
  function byCreatedDesc(a, b) { return new Date(b.created_at || 0) - new Date(a.created_at || 0); }

  function startPolling() {
    if (Store.mode !== 'supabase') return;
    const tick = async () => {
      if (document.visibilityState !== 'visible') return;
      const before = dataSig();
      try {
        await loadAll();
        if (dataSig() !== before) render();
      } catch (e) { /* 조용히 넘어가고 다음 주기에 재시도 */ }
    };
    setInterval(tick, Number(CFG.POLL_MS) || 5000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') tick();
    });
  }
  function dataSig() {
    return JSON.stringify([state.messages, state.events, state.wishes, state.notices, state.statuses, state.academy]);
  }

  /* ---------------- 읽지 않은 글 배지 ---------------- */
  /* 탭별 '마지막으로 본 시각'만 이 기기에 저장합니다.
     처음 연 기기에서는 지금 시각으로 시작해, 원래 있던 글까지
     모두 새 글로 보이지 않게 합니다. */
  function readSeen() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(SEEN_KEY)); } catch (e) { raw = null; }
    const nowISO = new Date().toISOString();
    const out = {};
    let changed = false;
    UNREAD_TABS.forEach((k) => {
      if (raw && raw[k]) out[k] = String(raw[k]);
      else { out[k] = nowISO; changed = true; }
    });
    if (changed) writeSeen(out);
    return out;
  }
  function writeSeen(map) {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(map)); } catch (e) { /* 저장 못 해도 동작 */ }
  }
  function markSeen(tab) {
    if (UNREAD_TABS.indexOf(tab) < 0) return;
    seen[tab] = new Date().toISOString();
    writeSeen(seen);
  }
  function unreadCounts() {
    const me = state.profile;
    const fresh = (iso, tab) => new Date(iso || 0).getTime() > new Date(seen[tab] || 0).getTime();
    return {
      chat: state.messages.filter((m) => m.author !== me && fresh(m.created_at, 'chat')).length,
      wishes: state.wishes.filter((w) => w.author !== me && fresh(w.created_at, 'wishes')).length,
      home: state.notices.filter((n) => n.author !== me && fresh(n.created_at, 'home')).length,
      schedule: state.events.filter((e) => e.member !== me && fresh(e.created_at, 'schedule')).length
    };
  }
  function renderBadges() {
    const counts = unreadCounts();
    const total = counts.chat + counts.wishes + counts.home + counts.schedule;
    $$('.tabbar [data-tab], .side-nav [data-tab]').forEach((btn) => {
      const n = counts[btn.getAttribute('data-tab')] || 0;
      const label = btn.getAttribute('data-label') || btn.textContent.trim();
      if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', label);
      let badge = btn.querySelector('.nav-badge');
      if (n > 0) {
        if (!badge) {
          badge = document.createElement('b');
          badge.className = 'nav-badge';
          btn.appendChild(badge);
        }
        badge.textContent = n > 99 ? '99+' : String(n);
        btn.classList.add('has-unread');
        btn.setAttribute('aria-label', label + ' · 새 글 ' + n + '개');
      } else {
        if (badge) badge.remove();
        btn.classList.remove('has-unread');
        btn.setAttribute('aria-label', label);
      }
    });
    syncAppBadge(total);
    return total;
  }
  /* 홈 화면 아이콘 배지(Badging API)는 지원하는 환경에서만 조용히 동작합니다. */
  function syncAppBadge(total) {
    if (total === lastBadge) return;
    lastBadge = total;
    try {
      if (total > 0) {
        if (typeof navigator.setAppBadge === 'function') {
          const p = navigator.setAppBadge(total);
          if (p && p.catch) p.catch(() => {});
        }
      } else {
        if (typeof navigator.clearAppBadge === 'function') {
          const p = navigator.clearAppBadge();
          if (p && p.catch) p.catch(() => {});
        }
        const ctrl = navigator.serviceWorker && navigator.serviceWorker.controller;
        if (ctrl) ctrl.postMessage({ type: 'clear-badge' });
      }
    } catch (e) { /* 배지 미지원 */ }
  }

  /* ---------------- 웹 푸시 ---------------- */
  function isStandalone() {
    try {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    } catch (e) { return false; }
  }
  function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent); }
  function pushSupported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined';
  }
  async function registerSW() {
    if (!('serviceWorker' in navigator)) return null;
    try {
      swReg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      return swReg;
    } catch (e) { return null; }
  }
  async function getReg() {
    if (swReg) return swReg;
    try {
      const r = await navigator.serviceWorker.getRegistration('./');
      if (r) { swReg = r; return r; }
    } catch (e) { /* 아래에서 새로 등록 */ }
    return await registerSW();
  }
  function urlBase64ToUint8Array(value) {
    const pad = '='.repeat((4 - (value.length % 4)) % 4);
    const base64 = (value + pad).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function pushBannerDismissed() {
    try { return localStorage.getItem(PUSH_BANNER_KEY) === 'off'; } catch (e) { return false; }
  }
  function pushBannerHTML() {
    if (pushBannerDismissed() || !pushSupported()) return '';
    if (!isStandalone() || Notification.permission !== 'default') return '';
    return '<div class="push-banner">' +
      '<p>🔔 <b>새 글 알림</b>을 켜면 가족이 글을 올릴 때 바로 알 수 있어요.</p>' +
      '<button type="button" class="btn-primary sm" data-action="enable-push">켜기</button>' +
      '<button type="button" class="banner-x" data-action="dismiss-push-banner" aria-label="안내 닫기">✕</button>' +
      '</div>';
  }
  function pushSectionHTML() {
    const badgeOk = typeof navigator.setAppBadge === 'function';
    let status = '꺼짐';
    let tone = '';
    if (!pushState.supported) { status = '이 브라우저는 미지원'; tone = 'off'; }
    else if (pushState.permission === 'denied') { status = '차단됨'; tone = 'off'; }
    else if (pushState.subscribed) { status = '켜짐'; tone = 'on'; }

    let html = '<h3 class="sub-h">🔔 푸시 알림 & 배지</h3>' +
      '<div class="kv"><span>알림</span><b class="push-state ' + tone + '">' + status + '</b></div>' +
      '<div class="kv"><span>홈 화면 배지</span><b>' + (badgeOk ? '지원' : '미지원') + '</b></div>';

    if (isIOS() && !isStandalone()) {
      html += '<p class="push-guide">아이폰에서는 \'홈 화면에 추가\'로 연 앱에서만 알림을 켤 수 있어요.</p>';
    }

    if (!pushState.supported) {
      html += '<p class="muted small">이 브라우저에서는 웹 푸시를 쓸 수 없어요. 탭 배지는 그대로 동작합니다.</p>';
    } else if (pushState.permission === 'denied') {
      html += '<p class="muted small">브라우저 설정에서 이 사이트의 알림을 허용한 뒤 다시 시도해 주세요.</p>';
    } else if (pushState.subscribed) {
      html += '<button type="button" class="btn-ghost full" data-action="disable-push"' + (pushState.busy ? ' disabled' : '') + '>알림 끄기</button>';
    } else {
      html += '<button type="button" class="btn-primary full" data-action="enable-push"' + (pushState.busy ? ' disabled' : '') + '>🔔 새 글 알림 켜기</button>';
    }

    if (pushState.msg) html += '<p class="push-msg">' + esc(pushState.msg) + '</p>';
    html += '<p class="muted small">새 글이 올라오면 알림이 오고, 앱 아이콘에 안 읽은 글 숫자가 표시돼요. 알림을 켜지 않아도 탭 배지는 항상 동작합니다.</p>';
    return html;
  }
  function updatePushSection() {
    const el = document.getElementById('pushSection');
    if (el) el.innerHTML = pushSectionHTML();
  }
  async function refreshPushState() {
    pushState.supported = pushSupported();
    if (typeof Notification !== 'undefined') pushState.permission = Notification.permission || 'default';
    if (pushState.supported) {
      try {
        const reg = await getReg();
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        pushState.subscribed = !!sub;
      } catch (e) { pushState.subscribed = false; }
    }
    updatePushSection();
  }
  async function saveSubscriptionRow(row) {
    if (Store.mode !== 'supabase') return false;
    try { await Store.savePushSubscription(row); return true; }
    catch (err) { console.warn('push subscription save failed', err); return false; }
  }
  async function deleteSubscriptionRow(endpoint) {
    if (Store.mode !== 'supabase') return false;
    try { await Store.deletePushSubscription(endpoint); return true; }
    catch (err) { console.warn('push subscription delete failed', err); return false; }
  }
  async function enablePush() {
    if (pushState.busy) return;
    pushState.busy = true;
    pushState.msg = '';
    updatePushSection();
    try {
      if (!pushSupported()) {
        pushState.msg = '이 브라우저에서는 알림을 켤 수 없어요.';
        return;
      }
      if (isIOS() && !isStandalone()) {
        pushState.msg = "아이폰에서는 '홈 화면에 추가'로 연 앱에서만 알림을 켤 수 있어요.";
        toast("아이폰은 '홈 화면에 추가' 후 알림을 켤 수 있어요");
        return;
      }
      if (!CFG.VAPID_PUBLIC_KEY) {
        pushState.msg = '알림 키가 아직 설정되지 않았어요.';
        return;
      }
      let perm = Notification.permission;
      if (perm === 'default') perm = await Notification.requestPermission();
      pushState.permission = perm;
      if (perm !== 'granted') {
        pushState.msg = perm === 'denied'
          ? '알림이 차단되어 있어요. 브라우저 설정에서 허용해 주세요.'
          : '알림 권한을 허용하지 않아 알림을 켜지 못했어요.';
        toast('알림 권한이 필요해요');
        return;
      }
      const reg = await getReg();
      if (!reg) {
        pushState.msg = '알림을 준비하지 못했어요. 새로고침 후 다시 시도해 주세요.';
        return;
      }
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(CFG.VAPID_PUBLIC_KEY)
        });
      }
      const json = sub.toJSON ? sub.toJSON() : {};
      const keys = json.keys || {};
      const saved = await saveSubscriptionRow({
        endpoint: sub.endpoint,
        p256dh: keys.p256dh || '',
        auth: keys.auth || '',
        member: state.profile
      });
      pushState.subscribed = true;
      pushState.msg = saved
        ? '이제 가족이 글을 올리면 알림과 아이콘 배지가 표시돼요.'
        : '이 기기에서는 알림을 켰어요. 알림 서버(푸시 발송 함수)가 아직 준비되지 않아 실제 알림은 그 뒤에 도착해요.';
      toast('알림을 켰어요 🔔');
    } catch (err) {
      console.error(err);
      pushState.msg = '알림을 켜지 못했어요. 잠시 후 다시 시도해 주세요.';
    } finally {
      pushState.busy = false;
      updatePushSection();
      render();
    }
  }
  async function disablePush() {
    if (pushState.busy) return;
    pushState.busy = true;
    pushState.msg = '';
    updatePushSection();
    try {
      const reg = await getReg();
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        const endpoint = sub.endpoint;
        try { await sub.unsubscribe(); } catch (e) { /* 무시 */ }
        await deleteSubscriptionRow(endpoint);
      }
      pushState.subscribed = false;
      pushState.msg = '알림을 껐어요.';
      toast('알림을 껐어요');
    } catch (err) {
      console.error(err);
      pushState.msg = '알림을 끄지 못했어요. 잠시 후 다시 시도해 주세요.';
    } finally {
      pushState.busy = false;
      updatePushSection();
      render();
    }
  }
  function dismissPushBanner() {
    try { localStorage.setItem(PUSH_BANNER_KEY, 'off'); } catch (e) { /* 무시 */ }
    render();
  }
  /* 새 글을 올린 뒤 다른 가족에게 푸시를 보냅니다.
     Edge Function이 아직 없어도 글 저장은 그대로 진행되도록 조용히 넘깁니다. */
  function notifyFamily(title, body, tag) {
    if (Store.mode !== 'supabase') return;
    const base = String(CFG.SUPABASE_URL || '').replace(/\/+$/, '');
    if (!base || !CFG.VAPID_PUBLIC_KEY) return;
    try {
      const p = fetch(base + '/functions/v1/send-push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: CFG.SUPABASE_ANON_KEY,
          Authorization: 'Bearer ' + CFG.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({ senderMember: state.profile, title: title, body: body, tag: tag })
      });
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* 알림 서버가 없어도 무시 */ }
  }

  /* ---------------- 렌더 ---------------- */
  function render() {
    markSeen(state.tab);
    updateChrome();
    const view = $('#view');
    if (!view) return;
    let html = '';
    if (state.tab === 'chat') html = chatHTML();
    else if (state.tab === 'schedule') html = scheduleHTML();
    else if (state.tab === 'wishes') html = wishesHTML();
    else html = homeHTML();
    view.innerHTML = html;
    view.setAttribute('data-view', state.tab);

    if (state.tab === 'chat' && state.scrollChat) {
      state.scrollChat = false;
      requestAnimationFrame(() => {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'auto' });
      });
    }
  }

  function updateChrome() {
    const now = new Date();
    const d = $('#topDate');
    if (d) d.textContent = (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + WEEK_SHORT[now.getDay()] + '요일';
    const av = $('#topAvatar');
    if (av) { const me = member(state.profile); av.innerHTML = avatar(me); }
    const sm = $('#sideMe');
    if (sm) {
      const me = member(state.profile);
      sm.innerHTML = avatar(me) + '<span class="side-me-text"><b>' + esc(me.name) + '</b><small>' + esc(me.role) + ' · 설정</small></span>';
    }
    $$('.tabbar [data-tab], .side-nav [data-tab]').forEach((b) => {
      const on = b.getAttribute('data-tab') === state.tab;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    renderBadges();
  }

  function switchTab(tab) {
    if (!tab) return;
    state.tab = tab;
    state.chatOpen = null;
    if (tab === 'chat') {
      state.scrollChat = true;
      state.academyView = state.academyView || 'weekly';
    }
    render();
    if (tab === 'chat') {
      requestAnimationFrame(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'auto' }));
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  /* ---------------- 홈 ---------------- */
  function todayItems() {
    const items = [];
    const dow = todayDayNumber();
    const today = todayISO();
    state.academy.filter((a) => Number(a.day_of_week) === dow).forEach((a) => {
      items.push({ time: a.start_time, end: a.end_time, title: a.subject, sub: a.place, member: a.member, kind: 'academy' });
    });
    state.events.filter((e) => e.event_date === today).forEach((e) => {
      items.push({ time: e.event_time, title: e.title, sub: e.memo, member: e.member, kind: 'event', done: !!e.done });
    });
    return items.sort((a, b) => String(a.time || '99:99').localeCompare(String(b.time || '99:99')));
  }

  function homeHTML() {
    const now = new Date();
    const me = member(state.profile);
    const g = greeting();
    const items = todayItems();
    const pinned = state.notices.filter((n) => n.pinned).sort(byCreatedDesc);
    const normal = state.notices.filter((n) => !n.pinned).sort(byCreatedDesc);
    const notices = pinned.concat(normal);

    return '' +
      '<section class="hero">' +
        '<div class="hero-deco a"></div><div class="hero-deco b"></div>' +
        '<div class="hero-top"><span class="hero-date">' + (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + WEEK_FULL[now.getDay()] + '</span>' +
          '<span class="hero-emoji">' + g.emoji + '</span></div>' +
        '<h1>' + g.word + ', 현남매네!</h1>' +
        '<p>' + heroLine() + '</p>' +
        '<div class="hero-family">' + allMembers().map((m) => '<span class="hero-av" style="--c:' + m.color + ';--bg:' + m.soft + '">' + m.emoji + '</span>').join('') +
          '<span class="hero-family-text">우리 가족 4명</span></div>' +
      '</section>' +

      pushBannerHTML() +

      '<section class="card">' +
        '<div class="sec-head"><h2>오늘의 일정</h2><span class="count-pill">' + items.length + '</span>' +
          '<button type="button" class="link" data-tab="schedule">전체 보기 ›</button></div>' +
        (items.length
          ? '<div class="sched-list">' + items.map(todayRow).join('') + '</div>'
          : emptyState('🌿', '오늘은 여유로운 하루예요', '가족 모두 느긋하게 쉬어 가요.')) +
      '</section>' +

      '<section class="card">' +
        '<div class="sec-head"><h2>중요 공지</h2>' +
          '<button type="button" class="link" data-action="add-notice">＋ 공지 쓰기</button></div>' +
        (notices.length
          ? '<div class="notice-list">' + notices.map(noticeItem).join('') + '</div>'
          : emptyState('📌', '아직 공지가 없어요', '가족에게 알릴 일을 남겨 보세요.')) +
      '</section>' +

      '<section class="card">' +
        '<div class="sec-head"><h2>가족 한줄 상태</h2><span class="hint">오늘 기분은?</span></div>' +
        '<div class="status-list">' + allMembers().map(statusRow).join('') + '</div>' +
      '</section>' +

      (Store.mode === 'local'
        ? (state.storageWarning
            ? '<div class="demo-note warn">⚠️ Supabase 테이블을 찾지 못해 <b>데모 데이터</b>로 보여드려요.<br>' +
              'SQL Editor에서 <code>supabase_schema.sql</code>을 실행한 뒤 새로고침해 주세요. ' +
              '<button type="button" class="link" data-action="open-settings">설정</button></div>'
            : '<div class="demo-note">🧪 지금은 <b>데모 모드</b>예요 · 이 기기에만 저장됩니다. ' +
              '<button type="button" class="link" data-action="open-settings">설정 보기</button></div>')
        : '');
  }

  function todayRow(item) {
    const m = member(item.member);
    const kind = item.kind === 'academy' ? '학원' : (KIND_META[item.kind] ? KIND_META[item.kind].label : '');
    return '<div class="sched-row' + (item.done ? ' is-done' : '') + '">' +
      '<div class="sched-time"><b>' + (item.time ? fmtTime(item.time) : '종일') + '</b>' +
        (item.end ? '<span>~' + fmtTime(item.end) + '</span>' : '') + '</div>' +
      '<div class="sched-body"><strong>' + esc(item.title) + '</strong>' +
        (item.sub ? '<small>' + esc(item.sub) + '</small>' : '') + '</div>' +
      '<span class="chip-m" style="--c:' + m.color + ';--bg:' + m.soft + '">' + m.emoji + ' ' + esc(m.name) + '</span>' +
      '</div>';
  }

  function noticeItem(n) {
    const a = member(n.author);
    return '<article class="notice' + (n.pinned ? ' pinned' : '') + '" data-action="edit-notice" data-id="' + n.id + '">' +
      '<div class="notice-head">' + (n.pinned ? '<span class="pin-badge">📌 고정</span>' : '') +
        '<strong>' + esc(n.title) + '</strong>' +
        '<button type="button" class="icon-btn" data-action="edit-notice" data-id="' + n.id + '" aria-label="공지 수정">✏️</button>' +
        '<button type="button" class="icon-btn" data-action="del-notice" data-id="' + n.id + '" aria-label="공지 삭제">✕</button></div>' +
      (n.body ? '<p>' + esc(n.body) + '</p>' : '') +
      '<div class="meta">' + a.emoji + ' ' + esc(a.name) + ' · ' + relDay(n.created_at) + '</div>' +
      '</article>';
  }

  function statusRow(m) {
    const st = state.statuses.filter((s) => s.member === m.id)[0];
    return '<div class="status-row">' + avatar(m) +
      '<div class="status-main"><span class="status-name">' + esc(m.name) + '</span>' +
        '<span class="status-text' + (st ? '' : ' muted') + '">' + (st ? esc(st.status_text) : '상태를 남겨 보세요') + '</span></div>' +
      '<button type="button" class="icon-btn" data-action="edit-status" data-member="' + m.id + '" aria-label="' + esc(m.name) + ' 상태 수정">✏️</button>' +
      '</div>';
  }

  /* ---------------- 가족 톡 ---------------- */
  function chatHTML() {
    const me = member(state.profile);
    const groups = groupMessages(state.messages);
    return '' +
      '<div class="page-head"><div><h1>가족 톡</h1><p>' + MEMBERS.length + '명이 함께 이야기해요</p></div>' +
        '<button type="button" class="icon-btn" data-action="open-settings" aria-label="설정">⚙️</button></div>' +
      '<div class="chat-box"><div class="chat-list" id="chatList">' +
        (groups.length ? groups.map(chatGroup).join('') : emptyState('💬', '아직 대화가 없어요', '첫 마디를 남겨 보세요.')) +
      '</div></div>' +
      '<form id="chatForm" class="composer" autocomplete="off">' +
        '<span class="composer-me" style="--c:' + me.color + ';--bg:' + me.soft + '" title="보내는 사람">' + me.emoji + '</span>' +
        '<input id="chatInput" name="body" maxlength="1000" placeholder="메시지를 입력하세요" value="' + esc(state.draft) + '">' +
        '<button type="submit" class="send-btn" aria-label="보내기">↑</button>' +
      '</form>';
  }

  function profileChip(m) {
    const on = state.profile === m.id;
    return '<button type="button" class="profile-chip' + (on ? ' active' : '') + '" data-action="set-profile" data-member="' + m.id + '"' +
      ' style="--c:' + m.color + ';--bg:' + m.soft + '" aria-pressed="' + on + '">' +
      '<span class="avatar sm">' + m.emoji + '</span><span>' + esc(m.name) + '</span></button>';
  }

  function groupMessages(messages) {
    const groups = [];
    messages.forEach((m) => {
      const key = ymd(new Date(m.created_at || Date.now()));
      const last = groups[groups.length - 1];
      if (!last || last.key !== key) groups.push({ key: key, items: [m] });
      else groups[groups.length - 1].items.push(m);
    });
    return groups;
  }

  function chatGroup(g) {
    return '<div class="day-sep"><span>' + fmtDayLabel(g.key) + '</span></div>' + g.items.map(msgHTML).join('');
  }

  function msgHTML(m) {
    const a = member(m.author);
    const mine = m.author === state.profile;
    const reactions = normalizeReactions(m.reactions);
    const pills = Object.keys(reactions).map((e) => {
      const who = reactions[e];
      const on = who.indexOf(state.profile) >= 0;
      return '<button type="button" class="react-pill' + (on ? ' on' : '') + '" data-action="react" data-id="' + m.id + '" data-emoji="' + e + '">' +
        e + '<span>' + who.length + '</span></button>';
    }).join('');
    const open = state.chatOpen === m.id;
    return '<div class="msg' + (mine ? ' mine' : '') + '" data-id="' + m.id + '">' +
      (mine ? '' : avatar(a, 'sm')) +
      '<div class="msg-col">' +
        (mine ? '' : '<span class="msg-name">' + esc(a.name) + '</span>') +
        '<button type="button" class="bubble" data-action="msg-tools" data-id="' + m.id + '">' + esc(m.body) + '</button>' +
        '<div class="msg-tools' + (open ? ' open' : '') + '">' +
          REACTIONS.map((e) => '<button type="button" data-action="react" data-id="' + m.id + '" data-emoji="' + e + '" aria-label="' + e + ' 리액션">' + e + '</button>').join('') +
          (mine ? '<button type="button" class="danger" data-action="del-msg" data-id="' + m.id + '">삭제</button>' : '') +
        '</div>' +
        (pills ? '<div class="react-row">' + pills + '</div>' : '') +
        '<span class="msg-time">' + fmtClock(m.created_at) + '</span>' +
      '</div>' +
    '</div>';
  }

  /* ---------------- 학교·학원 일정 ---------------- */
  function scheduleHTML() {
    const seg = '<div class="segmented">' +
      '<button type="button" class="' + (state.academyView === 'weekly' ? 'active' : '') + '" data-action="academy-view" data-view="weekly">주간 시간표</button>' +
      '<button type="button" class="' + (state.academyView === 'calendar' ? 'active' : '') + '" data-action="academy-view" data-view="calendar">날짜별 일정</button>' +
      '</div>';
    return '<div class="page-head"><div><h1>학교·학원 일정</h1><p>' +
      (state.academyView === 'weekly' ? '매주 반복되는 학원·학교 시간표' : '날짜가 정해진 학교·가족 일정') +
      '</p></div>' +
      (state.academyView === 'weekly' ? '<button type="button" class="btn-soft sm" data-action="add-academy">＋ 추가</button>' : '') +
      '</div>' + seg +
      (state.academyView === 'calendar' ? calendarHTML() : weeklyHTML());
  }

  function weeklyHTML() {
    const filters = [{ id: 'all', label: '전체' }].concat(allMembers().map((m) => ({ id: m.id, label: m.name }))).concat([{ id: 'family', label: '가족' }]);
    const list = state.academy.filter((a) => state.academyFilter === 'all' || a.member === state.academyFilter);
    const dow = todayDayNumber();
    let html = '<div class="filter-row"><div class="chips">' +
      filters.map((f) => '<button type="button" class="chip' + (state.academyFilter === f.id ? ' active' : '') + '" data-action="academy-filter" data-filter="' + f.id + '">' + esc(f.label) + '</button>').join('') +
      '</div></div>';

    html += '<div class="week-grid">';
    for (let d = 1; d <= 7; d++) {
      const slots = list.filter((a) => Number(a.day_of_week) === d)
        .sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));
      const isToday = d === dow;
      html += '<section class="day-block' + (isToday ? ' today' : '') + '">' +
        '<header class="day-head"><span class="day-title">' + WEEK_FULL[d % 7] + '</span>' +
          (isToday ? '<span class="today-pill">오늘</span>' : '') +
          '<span class="day-count">' + slots.length + '</span></header>' +
        '<div class="slots">' +
          (slots.length ? slots.map(slotHTML).join('') : '<div class="day-empty">여유로운 하루 🌿</div>') +
        '</div></section>';
    }
    html += '</div>';
    return html;
  }

  function slotHTML(s) {
    const m = member(s.member);
    const sub = (s.place ? esc(s.place) + ' · ' : '') + m.emoji + ' ' + esc(m.name);
    return '<div class="slot-card" style="--c:' + m.color + ';--bg:' + m.soft + '">' +
      '<div class="slot-time">' + esc(s.start_time) + '<span>~' + esc(s.end_time) + '</span></div>' +
      '<div class="slot-body"><strong>' + esc(s.subject) + '</strong><small>' + sub + '</small></div>' +
      '<button type="button" class="icon-btn tiny slot-x" data-action="del-academy" data-id="' + s.id + '" aria-label="시간표 삭제">✕</button>' +
      '</div>';
  }

  function calendarHTML() {
    const y = state.calYear;
    const m = state.calMonth;
    const first = new Date(y, m, 1);
    const startDow = first.getDay();
    const daysIn = new Date(y, m + 1, 0).getDate();
    const today = todayISO();
    const monthPrefix = y + '-' + pad2(m + 1);
    const monthEvents = state.events.filter((e) => String(e.event_date || '').indexOf(monthPrefix) === 0);

    let cells = '';
    for (let i = 0; i < startDow; i++) cells += '<span class="cal-cell empty"></span>';
    for (let d = 1; d <= daysIn; d++) {
      const iso = monthPrefix + '-' + pad2(d);
      const evs = monthEvents.filter((e) => e.event_date === iso);
      const dots = evs.slice(0, 3).map((e) => {
        const meta = KIND_META[e.kind] || KIND_META.family;
        return '<i style="background:' + meta.color + '"></i>';
      }).join('');
      cells += '<button type="button" class="cal-cell' + (iso === today ? ' is-today' : '') + (iso === state.selDate ? ' is-sel' : '') + '"' +
        ' data-action="pick-date" data-date="' + iso + '"><span class="cal-num">' + d + '</span>' +
        (dots ? '<span class="cal-dots">' + dots + '</span>' : '') + '</button>';
    }

    const dayEvents = state.events.filter((e) => e.event_date === state.selDate)
      .sort((a, b) => String(a.event_time || '99:99').localeCompare(String(b.event_time || '99:99')));

    const upcoming = state.events.filter((e) => e.event_date >= today)
      .sort((a, b) => (a.event_date + (a.event_time || '')).localeCompare(b.event_date + (b.event_time || '')))
      .slice(0, 6);

    return '<section class="card cal-card">' +
      '<div class="cal-head"><button type="button" class="icon-btn" data-action="cal-prev" aria-label="이전 달">‹</button>' +
        '<strong>' + y + '년 ' + (m + 1) + '월</strong>' +
        '<button type="button" class="icon-btn" data-action="cal-next" aria-label="다음 달">›</button></div>' +
      '<div class="cal-week">' + WEEK_SHORT.map((w) => '<span>' + w + '</span>').join('') + '</div>' +
      '<div class="cal-grid">' + cells + '</div>' +
      '</section>' +

      '<section class="card">' +
        '<div class="sec-head"><h2>' + dateLabel(state.selDate) + '</h2><span class="count-pill">' + dayEvents.length + '</span>' +
          '<button type="button" class="link" data-action="add-event" data-date="' + state.selDate + '">＋ 추가</button></div>' +
        (dayEvents.length ? '<div class="event-list">' + dayEvents.map(eventRow).join('') + '</div>'
          : emptyState('📅', '이 날은 일정이 없어요', '필요한 일정을 추가해 보세요.')) +
      '</section>' +

      '<section class="card">' +
        '<div class="sec-head"><h2>다가오는 일정</h2></div>' +
        (upcoming.length ? '<div class="event-list">' + upcoming.map(upcomingRow).join('') + '</div>'
          : emptyState('🌤️', '다가오는 일정이 없어요', '')) +
      '</section>';
  }

  function eventRow(e) {
    const m = member(e.member);
    const meta = KIND_META[e.kind] || KIND_META.family;
    return '<div class="event-row' + (e.done ? ' is-done' : '') + '">' +
      '<button type="button" class="check' + (e.done ? ' on' : '') + '" data-action="toggle-event" data-id="' + e.id + '" aria-label="완료 표시" aria-pressed="' + !!e.done + '"></button>' +
      '<div class="event-main"><div class="event-title">' + esc(e.title) + '</div>' +
        '<div class="event-meta"><span class="kind-dot" style="background:' + meta.color + '"></span>' + meta.label +
          (e.event_time ? ' · ' + fmtTime(e.event_time) : '') + ' · ' + esc(m.name) + '</div>' +
        (e.memo ? '<div class="event-memo">' + esc(e.memo) + '</div>' : '') + '</div>' +
      '<button type="button" class="icon-btn tiny" data-action="del-event" data-id="' + e.id + '" aria-label="일정 삭제">✕</button>' +
      '</div>';
  }

  function upcomingRow(e) {
    const m = member(e.member);
    const meta = KIND_META[e.kind] || KIND_META.family;
    return '<div class="event-row compact' + (e.done ? ' is-done' : '') + '">' +
      '<span class="up-date">' + (parseYmd(e.event_date).getMonth() + 1) + '/' + parseYmd(e.event_date).getDate() + '</span>' +
      '<div class="event-main"><div class="event-title">' + esc(e.title) + '</div>' +
        '<div class="event-meta"><span class="kind-dot" style="background:' + meta.color + '"></span>' + meta.label +
          (e.event_time ? ' · ' + fmtTime(e.event_time) : '') + ' · ' + esc(m.name) + '</div></div>' +
      '</div>';
  }

  /* ---------------- 위시보드 ---------------- */
  function wishesHTML() {
    const filter = state.wishFilter;
    const cat = catOf(filter);
    const items = state.wishes.filter((w) => w.category === filter)
      .sort((a, b) => (a.done === b.done ? byCreatedDesc(a, b) : (a.done ? 1 : -1)));

    return '<div class="page-head"><div><h1>우리 위시보드</h1><p>먹고 싶은 것, 가고 싶은 곳, 하고 싶은 것</p></div>' +
        '<button type="button" class="btn-primary sm" data-action="add-wish">＋ 글쓰기</button></div>' +
      '<div class="segmented wish-seg">' + CATS.map((c) =>
        '<button type="button" class="' + (filter === c.id ? 'active' : '') + '" data-action="wish-filter" data-filter="' + c.id + '">' +
        c.emoji + ' ' + esc(c.short) + '</button>').join('') + '</div>' +
      '<div class="wish-summary"><span>' + cat.emoji + ' ' + esc(cat.label) + '</span><b>' + items.length + '개</b></div>' +
      (items.length
        ? '<div class="wish-grid">' + items.map(wishCard).join('') + wishAddCard() + '</div>'
        : '<div class="card">' + emptyState(cat.emoji, '아직 아무것도 없어요', '가족에게 바라는 걸 편하게 올려 보세요.') + '</div>');
  }

  function wishAddCard() {
    return '<button type="button" class="wish-add" data-action="add-wish">' +
      '<span class="wish-add-icon">＋</span>' +
      '<b>새 위시 올리기</b>' +
      '<small>가족에게 바라는 걸 적어 보세요</small></button>';
  }

  function wishCard(w) {
    const cat = catOf(w.category);
    const a = member(w.author);
    const likes = arr(w.likes);
    const liked = likes.indexOf(state.profile) >= 0;
    const comments = arr(w.comments);
    return '<article class="wish-card' + (w.done ? ' is-done' : '') + '" data-action="open-wish" data-id="' + w.id + '">' +
      '<div class="wish-top"><span class="wish-emoji">' + cat.emoji + '</span>' +
        (w.done ? '<span class="done-badge">✅ ' + cat.doneLabel + '</span>' : '<time>' + relDay(w.created_at) + '</time>') + '</div>' +
      '<h3>' + esc(w.title) + '</h3>' +
      (w.description ? '<p>' + esc(w.description) + '</p>' : '') +
      '<div class="wish-foot">' +
        '<span class="wish-author">' + a.emoji + ' ' + esc(a.name) + '</span>' +
        '<span class="wish-actions">' +
          '<button type="button" class="heart-btn' + (liked ? ' on' : '') + '" data-action="toggle-like" data-id="' + w.id + '" aria-label="좋아요" aria-pressed="' + liked + '">' +
            '♥<b>' + likes.length + '</b></button>' +
          '<span class="cmt-count">💬 ' + comments.length + '</span>' +
        '</span></div>' +
      '</article>';
  }

  /* ---------------- 모달 ---------------- */
  function openModal(html, kind) {
    const root = $('#modalRoot');
    root.innerHTML = '<div class="scrim" data-action="close-modal"></div><div class="sheet" role="dialog" aria-modal="true">' + html + '</div>';
    root.classList.add('open');
    document.body.classList.add('modal-open');
    state.modalKind = kind || null;
    state.modalWish = null;
    const focusEl = root.querySelector('input:not([type=radio]):not([type=checkbox]), textarea, select');
    if (focusEl) setTimeout(() => { try { focusEl.focus(); } catch (e) { /* ignore */ } }, 120);
  }
  function closeModal() {
    const root = $('#modalRoot');
    if (!root) return;
    root.classList.remove('open');
    root.innerHTML = '';
    document.body.classList.remove('modal-open');
    state.modalKind = null;
    state.modalWish = null;
  }

  function openSettings() {
    const me = member(state.profile);
    openModal('' +
      '<div class="sheet-head"><h2>설정</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">✕</button></div>' +
      '<div class="sheet-body">' +
        '<h3 class="sub-h">내 프로필</h3>' +
        '<p class="muted small">이 기기는 <b>' + me.emoji + ' ' + esc(me.name) + '</b> 전용으로 고정되어 있어요. 톡·위시·공지가 이 이름으로 올라갑니다.</p>' +

        '<h3 class="sub-h">가족 이름</h3>' +
        '<form id="namesForm">' + allMembers().map((m) =>
          '<label class="field row"><span>' + esc(m.role) + '</span>' +
          '<input name="name_' + m.id + '" value="' + esc(m.name) + '" maxlength="10" placeholder="' + esc(m.name) + '"></label>').join('') +
          '<button type="submit" class="btn-soft full">이름 저장</button></form>' +

        '<h3 class="sub-h">데이터</h3>' +
        '<div class="kv"><span>저장 방식</span><b>' + (Store.mode === 'supabase' ? '가족 공유 · Supabase' : (state.storageWarning ? '데모 · Supabase 연결 오류' : '데모 · 이 기기에만 저장')) + '</b></div>' +
        (Store.mode === 'local'
          ? (state.storageWarning
              ? '<p class="muted small">Supabase에 연결했지만 테이블을 찾지 못했어요. Supabase SQL Editor에서 <code>supabase_schema.sql</code>을 실행한 뒤 새로고침해 주세요.</p>' +
                '<p class="muted small" style="opacity:.7">' + esc(String(state.storageWarning).slice(0, 180)) + '</p>'
              : '<p class="muted small">Supabase 주소와 키를 넣으면 가족 모두가 같은 내용을 실시간으로 봅니다.</p>') +
            '<button type="button" class="btn-ghost full" data-action="reset-demo">데모 데이터 초기화</button>'
          : '<p class="muted small">가족 모두가 같은 내용을 보고 있어요. 5초마다 새 소식을 확인합니다.</p>') +

        '<h3 class="sub-h">보안</h3>' +
        '<p class="muted small">가족 암호는 <code>js/config.js</code>의 <code>FAMILY_PIN</code> / <code>FAMILY_PIN_HASH</code>에서 바꿀 수 있어요. 이 기기에서 잠그면 다시 암호를 물어봅니다.</p>' +
        '<button type="button" class="btn-soft full" data-action="lock-app">이 기기 잠그기</button>' +

        '<section id="pushSection">' + pushSectionHTML() + '</section>' +
      '</div>', 'settings');
    refreshPushState();
  }

  function openNoticeModal(id) {
    const n = id ? state.notices.filter((x) => x.id === id)[0] : null;
    const editing = !!n;
    openModal('' +
      '<form id="noticeForm"' + (editing ? ' data-id="' + n.id + '"' : '') + '>' +
        '<div class="sheet-head"><h2>' + (editing ? '공지 수정' : '공지 쓰기') + '</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">✕</button></div>' +
        '<div class="sheet-body">' +
          '<label class="field"><span>제목</span><input name="title" required maxlength="60" placeholder="예) 이번 주말 할머니 댁 방문" value="' + (editing ? esc(n.title) : '') + '"></label>' +
          '<label class="field"><span>내용</span><textarea name="body" rows="4" maxlength="500" placeholder="가족에게 알릴 내용을 적어 주세요">' + (editing ? esc(n.body) : '') + '</textarea></label>' +
          '<label class="check-row"><input type="checkbox" name="pinned" value="1"' + (!editing || n.pinned ? ' checked' : '') + '><span>맨 위에 고정하기</span></label>' +
          '<button type="submit" class="btn-primary full">' + (editing ? '수정 저장' : '공지 올리기') + '</button>' +
        '</div>' +
      '</form>', 'notice');
  }

  function openEventModal(date) {
    const d = date || state.selDate || todayISO();
    openModal('' +
      '<form id="eventForm">' +
        '<div class="sheet-head"><h2>일정 추가</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">✕</button></div>' +
        '<div class="sheet-body">' +
          '<label class="field"><span>일정 이름</span><input name="title" required maxlength="60" placeholder="예) 현성 수학 시험"></label>' +
          '<div class="field-2">' +
            '<label class="field"><span>날짜</span><input type="date" name="event_date" value="' + esc(d) + '" required></label>' +
            '<label class="field"><span>시간</span><input type="time" name="event_time" value=""></label>' +
          '</div>' +
          '<div class="field-2">' +
            '<label class="field"><span>누구</span><select name="member">' +
              allMembers().map((m) => '<option value="' + m.id + '"' + (m.id === state.profile ? ' selected' : '') + '>' + m.emoji + ' ' + esc(m.name) + '</option>').join('') +
              '<option value="family">' + FAMILY.emoji + ' 가족 전체</option></select></label>' +
            '<label class="field"><span>종류</span><select name="kind">' +
              '<option value="school">학교</option><option value="study">학원</option><option value="home">집</option><option value="family">가족</option>' +
            '</select></label>' +
          '</div>' +
          '<label class="field"><span>메모 (선택)</span><input name="memo" maxlength="80" placeholder="장소, 준비물 등"></label>' +
          '<button type="submit" class="btn-primary full">일정 추가</button>' +
        '</div>' +
      '</form>', 'event');
  }

  function openAcademyModal() {
    openModal('' +
      '<form id="academyForm">' +
        '<div class="sheet-head"><h2>시간표 추가</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">✕</button></div>' +
        '<div class="sheet-body">' +
          '<div class="field-2">' +
            '<label class="field"><span>누구</span><select name="member">' +
              allMembers().map((m) => '<option value="' + m.id + '"' + (m.id === state.profile ? ' selected' : '') + '>' + m.emoji + ' ' + esc(m.name) + '</option>').join('') +
              '<option value="family">' + FAMILY.emoji + ' 가족 전체</option></select></label>' +
            '<label class="field"><span>요일</span><select name="day_of_week">' +
              [1, 2, 3, 4, 5, 6, 7].map((d) => '<option value="' + d + '"' + (d === todayDayNumber() ? ' selected' : '') + '>' + WEEK_FULL[d % 7] + '</option>').join('') +
            '</select></label>' +
          '</div>' +
          '<label class="field"><span>과목 / 이름</span><input name="subject" required maxlength="30" placeholder="예) 수학, 태권도"></label>' +
          '<div class="field-2">' +
            '<label class="field"><span>시작</span><input type="time" name="start_time" value="19:00" required></label>' +
            '<label class="field"><span>끝</span><input type="time" name="end_time" value="21:00" required></label>' +
          '</div>' +
          '<label class="field"><span>장소 (선택)</span><input name="place" maxlength="40" placeholder="예) 잠원 수학학원"></label>' +
          '<button type="submit" class="btn-primary full">시간표 추가</button>' +
        '</div>' +
      '</form>', 'academy');
  }

  function openStatusModal(memberId) {
    const m = member(memberId);
    const st = state.statuses.filter((s) => s.member === memberId)[0];
    openModal('' +
      '<form id="statusForm" data-member="' + m.id + '">' +
        '<div class="sheet-head"><h2>' + esc(m.name) + ' 상태</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">✕</button></div>' +
        '<div class="sheet-body">' +
          '<p class="muted small">오늘 기분이나 하고 있는 일을 한 줄로 남겨 보세요.</p>' +
          '<label class="field"><span>한줄 상태</span><input name="status_text" maxlength="60" value="' + esc(st ? st.status_text : '') + '" placeholder="예) 오늘은 집에서 쉬어요 🌿"></label>' +
          '<button type="submit" class="btn-primary full">저장</button>' +
        '</div>' +
      '</form>', 'status');
  }

  function openWishModal() {
    const sel = state.wishFilter || 'food';
    openModal('' +
      '<form id="wishForm">' +
        '<div class="sheet-head"><h2>위시 올리기</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">✕</button></div>' +
        '<div class="sheet-body">' +
          '<div class="cat-pick">' + CATS.map((c) =>
            '<label class="cat-option"><input type="radio" name="category" value="' + c.id + '"' + (c.id === sel ? ' checked' : '') + '>' +
            '<span class="cat-emoji">' + c.emoji + '</span><b>' + c.label + '</b></label>').join('') + '</div>' +
          '<label class="field"><span>제목</span><input name="title" required maxlength="60" placeholder="예) 이번 주말 한강 나들이"></label>' +
          '<label class="field"><span>설명 (선택)</span><textarea name="description" rows="3" maxlength="300" placeholder="왜 하고 싶은지 적어 주세요"></textarea></label>' +
          '<button type="submit" class="btn-primary full">올리기</button>' +
        '</div>' +
      '</form>', 'wish-add');
  }

  function openWish(id) {
    const w = state.wishes.filter((x) => x.id === id)[0];
    if (!w) return;
    const cat = catOf(w.category);
    const a = member(w.author);
    const likes = arr(w.likes);
    const liked = likes.indexOf(state.profile) >= 0;
    const comments = arr(w.comments).slice().sort(byCreatedAsc);
    openModal('' +
      '<div class="sheet-head"><h2>' + esc(w.title) + '</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">✕</button></div>' +
      '<div class="sheet-body">' +
        (w.description ? '<p class="wish-desc">' + esc(w.description) + '</p>' : '') +
        '<div class="meta">' + a.emoji + ' ' + esc(a.name) + ' · ' + relDay(w.created_at) + ' · ' + esc(cat.label) + '</div>' +
        '<div class="wish-cta">' +
          '<button type="button" class="heart-big' + (liked ? ' on' : '') + '" data-action="toggle-like" data-id="' + w.id + '">♥ ' + likes.length + '명</button>' +
          '<button type="button" class="btn-soft' + (w.done ? ' on' : '') + '" data-action="toggle-done" data-id="' + w.id + '">' +
            (w.done ? '✅ ' + cat.doneLabel + ' · 취소' : '✓ ' + cat.doneLabel) + '</button>' +
        '</div>' +
        '<h3 class="sub-h">댓글 ' + comments.length + '</h3>' +
        '<div class="comments">' + (comments.length ? comments.map((c) => {
          const cm = member(c.author);
          return '<div class="comment"><span class="avatar xs" style="--c:' + cm.color + ';--bg:' + cm.soft + '">' + cm.emoji + '</span>' +
            '<div><b>' + esc(cm.name) + '</b><p>' + esc(c.text) + '</p><time>' + relDay(c.created_at) + '</time></div></div>';
        }).join('') : '<p class="muted small">첫 댓글을 남겨 보세요.</p>') + '</div>' +
        '<form id="commentForm" data-id="' + w.id + '" class="comment-form">' +
          '<input name="text" maxlength="200" placeholder="댓글 남기기" autocomplete="off">' +
          '<button type="submit" class="btn-primary sm">등록</button>' +
        '</form>' +
        (w.author === state.profile ? '<button type="button" class="btn-ghost danger full" data-action="del-wish" data-id="' + w.id + '">글 삭제</button>' : '') +
      '</div>', 'wish');
    state.modalWish = id;
  }

  /* ---------------- 동작 ---------------- */
  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) {
      e.preventDefault();
      switchTab(tabBtn.getAttribute('data-tab'));
      return;
    }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.getAttribute('data-action');
    const id = el.getAttribute('data-id');

    switch (action) {
      case 'close-modal': closeModal(); break;
      case 'open-settings': openSettings(); break;
      case 'set-profile': setProfile(el.getAttribute('data-member')); break;
      case 'add-notice': openNoticeModal(); break;
      case 'edit-notice': openNoticeModal(id); break;
      case 'del-notice': delNotice(id); break;
      case 'edit-status': openStatusModal(el.getAttribute('data-member')); break;
      case 'msg-tools':
        state.chatOpen = (state.chatOpen === id ? null : id);
        render();
        break;
      case 'react': toggleReaction(id, el.getAttribute('data-emoji')); break;
      case 'del-msg': delMessage(id); break;
      case 'academy-view': state.academyView = el.getAttribute('data-view'); render(); break;
      case 'academy-filter': state.academyFilter = el.getAttribute('data-filter'); render(); break;
      case 'add-academy': openAcademyModal(); break;
      case 'del-academy': delAcademy(id); break;
      case 'pick-date': state.selDate = el.getAttribute('data-date'); render(); break;
      case 'cal-prev': shiftMonth(-1); break;
      case 'cal-next': shiftMonth(1); break;
      case 'add-event': openEventModal(el.getAttribute('data-date')); break;
      case 'toggle-event': toggleEvent(id); break;
      case 'del-event': delEvent(id); break;
      case 'wish-filter': state.wishFilter = el.getAttribute('data-filter'); render(); break;
      case 'add-wish': openWishModal(); break;
      case 'open-wish': openWish(id); break;
      case 'toggle-like': toggleLike(id); break;
      case 'toggle-done': toggleWishDone(id); break;
      case 'del-wish': delWish(id); break;
      case 'lock-app': lockApp(); break;
      case 'reset-demo': resetDemo(); break;
      case 'enable-push': enablePush(); break;
      case 'disable-push': disablePush(); break;
      case 'dismiss-push-banner': dismissPushBanner(); break;
      default: break;
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'chatInput') state.draft = e.target.value;
  });

  document.addEventListener('submit', async (e) => {
    const f = e.target;
    if (!f || !f.id) return;
    if (f.id === 'gateForm') return; // init에서 직접 처리
    e.preventDefault();

    if (f.id === 'chatForm') {
      await sendMessage();
    } else if (f.id === 'noticeForm') {
      await submitNotice(f);
    } else if (f.id === 'eventForm') {
      await submitEvent(f);
    } else if (f.id === 'academyForm') {
      await submitAcademy(f);
    } else if (f.id === 'statusForm') {
      await submitStatus(f);
    } else if (f.id === 'wishForm') {
      await submitWish(f);
    } else if (f.id === 'commentForm') {
      await submitComment(f);
    } else if (f.id === 'namesForm') {
      await submitNames(f);
    }
  });

  function formData(f) {
    const fd = new FormData(f);
    const out = {};
    fd.forEach((v, k) => { out[k] = typeof v === 'string' ? v.trim() : v; });
    return out;
  }
  function busy(f, on) {
    const btn = f.querySelector('button[type=submit]');
    if (btn) { btn.disabled = !!on; btn.classList.toggle('loading', !!on); }
  }

  /* ----- 톡 ----- */
  async function sendMessage() {
    const text = String(state.draft || '').trim();
    if (!text) return;
    state.draft = '';
    try {
      const saved = await Store.insert('messages', { author: state.profile, body: text, reactions: {} });
      state.messages.push(saved);
      state.messages.sort(byCreatedAsc);
      state.chatOpen = null;
      state.scrollChat = true;
      render();
      notifyFamily(memberName(state.profile), text.slice(0, 90), 'chat');
    } catch (err) {
      console.error(err);
      state.draft = text;
      render();
      toast('메시지를 보내지 못했어요');
    }
  }

  async function toggleReaction(id, emoji) {
    const m = state.messages.filter((x) => x.id === id)[0];
    if (!m || !emoji) return;
    const r = normalizeReactions(m.reactions);
    const who = Array.isArray(r[emoji]) ? r[emoji].slice() : [];
    const i = who.indexOf(state.profile);
    if (i >= 0) who.splice(i, 1); else who.push(state.profile);
    if (who.length) r[emoji] = who; else delete r[emoji];
    m.reactions = r;
    render();
    try { await Store.update('messages', id, { reactions: r }); }
    catch (err) { console.error(err); toast('리액션을 저장하지 못했어요'); }
  }

  async function delMessage(id) {
    if (!window.confirm('이 메시지를 삭제할까요?')) return;
    try {
      await Store.remove('messages', id);
      state.messages = state.messages.filter((x) => x.id !== id);
      render();
      toast('삭제했어요');
    } catch (err) { console.error(err); toast('삭제하지 못했어요'); }
  }

  function setProfile(id) {
    if (!validMemberId(id)) return;
    state.profile = id;
    try { localStorage.setItem(ME_KEY, id); } catch (e) { /* ignore */ }
    const me = member(id);
    render();
    if (state.modalKind === 'settings') openSettings();
    toast(esc(me.name) + ' 님으로 볼게요');
  }

  /* ----- 공지 ----- */
  async function submitNotice(f) {
    const data = formData(f);
    if (!data.title) return;
    const editId = f.getAttribute('data-id');
    const existing = editId ? state.notices.filter((x) => x.id === editId)[0] : null;
    const payload = {
      title: data.title,
      body: data.body || '',
      author: existing ? existing.author : state.profile,
      pinned: !!data.pinned
    };
    busy(f, true);
    try {
      if (editId) {
        const row = state.notices.filter((n) => n.id === editId)[0];
        const saved = await Store.update('notices', editId, payload);
        if (row) Object.assign(row, saved || payload);
        toast('공지를 수정했어요');
      } else {
        const saved = await Store.insert('notices', payload);
        state.notices.push(saved);
        toast('공지를 올렸어요');
        notifyFamily('📌 새 공지 — ' + data.title, memberName(payload.author) + ' 님이 올렸어요', 'home');
      }
      closeModal();
      if (state.tab !== 'home') state.tab = 'home';
      render();
    } catch (err) { console.error(err); toast('공지를 저장하지 못했어요'); }
    finally { busy(f, false); }
  }

  async function delNotice(id) {
    if (!window.confirm('이 공지를 삭제할까요?')) return;
    try {
      await Store.remove('notices', id);
      state.notices = state.notices.filter((n) => n.id !== id);
      render();
      toast('공지를 삭제했어요');
    } catch (err) { console.error(err); toast('삭제하지 못했어요'); }
  }

  /* ----- 상태 ----- */
  async function submitStatus(f) {
    const memberId = f.getAttribute('data-member');
    const data = formData(f);
    const text = data.status_text || '';
    const existing = state.statuses.filter((s) => s.member === memberId)[0];
    busy(f, true);
    try {
      if (existing) {
        const saved = await Store.update('status', existing.id, { status_text: text, updated_at: new Date().toISOString() });
        Object.assign(existing, saved || { status_text: text });
      } else {
        const saved = await Store.insert('status', { member: memberId, status_text: text, updated_at: new Date().toISOString() });
        state.statuses.push(saved);
      }
      closeModal();
      render();
      toast('상태를 남겼어요');
    } catch (err) { console.error(err); toast('저장하지 못했어요'); }
    finally { busy(f, false); }
  }

  /* ----- 일정 ----- */
  async function submitEvent(f) {
    const data = formData(f);
    if (!data.title || !data.event_date) return;
    busy(f, true);
    try {
      const saved = await Store.insert('events', {
        title: data.title,
        event_date: data.event_date,
        event_time: data.event_time || '',
        member: data.member || state.profile,
        kind: data.kind || 'family',
        memo: data.memo || '',
        done: false
      });
      state.events.push(saved);
      state.selDate = data.event_date;
      const d = parseYmd(data.event_date);
      state.calYear = d.getFullYear();
      state.calMonth = d.getMonth();
      closeModal();
      render();
      toast('일정을 추가했어요');
      notifyFamily('📅 새 일정 — ' + data.title,
        dateLabel(saved.event_date) + (saved.event_time ? ' ' + fmtTime(saved.event_time) : '') + ' · ' + memberName(saved.member),
        'schedule');
    } catch (err) { console.error(err); toast('일정을 추가하지 못했어요'); }
    finally { busy(f, false); }
  }

  async function toggleEvent(id) {
    const ev = state.events.filter((x) => x.id === id)[0];
    if (!ev) return;
    const next = !ev.done;
    ev.done = next;
    render();
    try { await Store.update('events', id, { done: next }); }
    catch (err) { console.error(err); toast('저장하지 못했어요'); }
  }

  async function delEvent(id) {
    if (!window.confirm('이 일정을 삭제할까요?')) return;
    try {
      await Store.remove('events', id);
      state.events = state.events.filter((x) => x.id !== id);
      render();
      toast('일정을 삭제했어요');
    } catch (err) { console.error(err); toast('삭제하지 못했어요'); }
  }

  function shiftMonth(delta) {
    let m = state.calMonth + delta;
    let y = state.calYear;
    if (m < 0) { m = 11; y -= 1; }
    if (m > 11) { m = 0; y += 1; }
    state.calMonth = m;
    state.calYear = y;
    render();
  }

  /* ----- 시간표 ----- */
  async function submitAcademy(f) {
    const data = formData(f);
    if (!data.subject || !data.start_time || !data.end_time) return;
    busy(f, true);
    try {
      const saved = await Store.insert('academy', {
        member: data.member || state.profile,
        day_of_week: Number(data.day_of_week) || 1,
        subject: data.subject,
        start_time: data.start_time,
        end_time: data.end_time,
        place: data.place || ''
      });
      state.academy.push(saved);
      closeModal();
      render();
      toast('시간표에 추가했어요');
    } catch (err) { console.error(err); toast('추가하지 못했어요'); }
    finally { busy(f, false); }
  }

  async function delAcademy(id) {
    if (!window.confirm('이 시간표를 삭제할까요?')) return;
    try {
      await Store.remove('academy', id);
      state.academy = state.academy.filter((x) => x.id !== id);
      render();
      toast('삭제했어요');
    } catch (err) { console.error(err); toast('삭제하지 못했어요'); }
  }

  /* ----- 위시보드 ----- */
  async function submitWish(f) {
    const data = formData(f);
    if (!data.title) return;
    busy(f, true);
    try {
      const saved = await Store.insert('wishes', {
        category: data.category || 'food',
        title: data.title,
        description: data.description || '',
        author: state.profile,
        likes: [],
        comments: [],
        done: false
      });
      state.wishes.push(saved);
      state.wishFilter = saved.category || state.wishFilter;
      closeModal();
      render();
      toast('위시보드에 올렸어요 ✨');
      notifyFamily('✨ 새 위시 — ' + data.title, memberName(saved.author || state.profile) + ' 님이 올렸어요', 'wishes');
    } catch (err) { console.error(err); toast('올리지 못했어요'); }
    finally { busy(f, false); }
  }

  async function toggleLike(id) {
    const w = state.wishes.filter((x) => x.id === id)[0];
    if (!w) return;
    const likes = arr(w.likes).slice();
    const i = likes.indexOf(state.profile);
    if (i >= 0) likes.splice(i, 1); else likes.push(state.profile);
    w.likes = likes;
    render();
    if (state.modalWish === id) openWish(id);
    try { await Store.update('wishes', id, { likes: likes }); }
    catch (err) { console.error(err); toast('저장하지 못했어요'); }
  }

  async function toggleWishDone(id) {
    const w = state.wishes.filter((x) => x.id === id)[0];
    if (!w) return;
    const next = !w.done;
    w.done = next;
    render();
    if (state.modalWish === id) openWish(id);
    else toast(next ? catOf(w.category).doneLabel : '완료를 취소했어요');
    try { await Store.update('wishes', id, { done: next }); }
    catch (err) { console.error(err); toast('저장하지 못했어요'); }
  }

  async function delWish(id) {
    if (!window.confirm('이 글을 삭제할까요?')) return;
    try {
      await Store.remove('wishes', id);
      state.wishes = state.wishes.filter((x) => x.id !== id);
      closeModal();
      render();
      toast('삭제했어요');
    } catch (err) { console.error(err); toast('삭제하지 못했어요'); }
  }

  async function submitComment(f) {
    const id = f.getAttribute('data-id');
    const data = formData(f);
    const text = data.text || '';
    if (!text) return;
    const w = state.wishes.filter((x) => x.id === id)[0];
    if (!w) return;
    const comments = arr(w.comments).slice();
    const c = {
      id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'c-' + Date.now(),
      author: state.profile,
      text: text,
      created_at: new Date().toISOString()
    };
    comments.push(c);
    w.comments = comments;
    try {
      await Store.update('wishes', id, { comments: comments });
      openWish(id);
    } catch (err) {
      console.error(err);
      w.comments = comments.filter((x) => x.id !== c.id);
      openWish(id);
      toast('댓글을 저장하지 못했어요');
    }
  }

  /* ----- 이름/보안 ----- */
  async function submitNames(f) {
    const data = formData(f);
    const next = {};
    MEMBERS.forEach((m) => {
      const v = data['name_' + m.id];
      if (v) next[m.id] = v;
    });
    state.names = next;
    try { localStorage.setItem(NAMES_KEY, JSON.stringify(next)); } catch (e) { /* ignore */ }
    closeModal();
    render();
    toast('이름을 저장했어요');
  }

  function lockApp() {
    try { localStorage.removeItem(UNLOCK_KEY); } catch (e) { /* ignore */ }
    closeModal();
    $('#app').hidden = true;
    $('#gate').hidden = false;
    const input = $('#pinInput');
    if (input) { input.value = ''; setTimeout(() => input.focus(), 200); }
  }

  async function resetDemo() {
    if (!window.confirm('데모 데이터를 처음 상태로 되돌릴까요? 지금까지 이 기기에 저장한 내용이 사라집니다.')) return;
    Store.resetLocal();
    await loadAll();
    closeModal();
    state.messages = state.messages.slice();
    render();
    toast('데모 데이터를 초기화했어요');
  }

  /* 테스트/디버그용 (콘솔에서 확인 가능) */
  window.FamilyHub = { state: state, render: render, Store: Store };
})();
