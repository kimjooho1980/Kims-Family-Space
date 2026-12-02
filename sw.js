/* ============================================================
   우리 가족 — 서비스 워커 (웹 푸시 + 홈 화면 배지)
   ------------------------------------------------------------
   하는 일
     1) 서버에서 온 push 메시지를 알림으로 띄웁니다.
     2) 알림과 함께 홈 화면 아이콘 배지에 숫자를 표시합니다.
     3) 알림을 누르면 앱 창을 열고 배지를 지웁니다.
   오프라인 캐시는 하지 않습니다. (업데이트가 바로 반영되도록)
   ============================================================ */
'use strict';

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

/* 푸시 본문 예시
   { "title": "엄마", "body": "다들 저녁 뭐 먹고 싶어?",
     "url": "https://.../Kims-Family-Space/", "badge": 1, "tag": "chat" } */
self.addEventListener('push', function (event) {
  var data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    try { data = { body: event.data ? event.data.text() : '' }; } catch (e2) { data = {}; }
  }

  var title = data.title || '우리 가족';
  var body = data.body || '새 소식이 도착했어요.';
  var tag = data.tag || 'family-hub';
  var url = data.url || './';
  var badgeCount = Number(data.badge) || 1;

  event.waitUntil((async function () {
    try {
      await self.registration.showNotification(title, {
        body: body,
        icon: './icon-192.png',
        badge: './favicon.png',
        tag: tag,
        renotify: true,
        data: { url: url }
      });
    } catch (e) {
      /* 알림을 못 띄워도 배지는 시도합니다. */
    }
    try {
      if (self.navigator && typeof self.navigator.setAppBadge === 'function') {
        await self.navigator.setAppBadge(badgeCount);
      }
    } catch (e) { /* 배지 미지원 브라우저 */ }
  })());
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || './';

  event.waitUntil((async function () {
    try {
      if (self.navigator && typeof self.navigator.clearAppBadge === 'function') {
        await self.navigator.clearAppBadge();
      }
    } catch (e) { /* 배지 미지원 브라우저 */ }

    var list = [];
    try { list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); } catch (e) { list = []; }

    for (var i = 0; i < list.length; i++) {
      var client = list[i];
      try {
        if ('focus' in client) { await client.focus(); return; }
        if ('navigate' in client) { await client.navigate(url); await client.focus(); return; }
      } catch (e) { /* 다음 창 시도 */ }
    }
    try { if (self.clients.openWindow) await self.clients.openWindow(url); } catch (e) { /* 무시 */ }
  })());
});

/* iOS 는 알림 탭에서 앱을 새로 열 때 배지를 자동으로 지우지 않습니다.
   앱이 열리며 보내는 메시지를 받아 배지를 정리합니다. */
self.addEventListener('message', function (event) {
  var data = event.data || {};
  if (data.type === 'clear-badge') {
    event.waitUntil((async function () {
      try {
        if (self.navigator && typeof self.navigator.clearAppBadge === 'function') {
          await self.navigator.clearAppBadge();
        }
      } catch (e) { /* 무시 */ }
    })());
  }
});
