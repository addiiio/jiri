importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyC2D3av97eAFqyOibTVHsAbkLVTbF2SyTo",
  authDomain: "jiri-805c8.firebaseapp.com",
  projectId: "jiri-805c8",
  storageBucket: "jiri-805c8.firebasestorage.app",
  messagingSenderId: "327026457231",
  appId: "1:327026457231:web:ea72faeff93bc0e0b74efa"
});

function getScopeBaseUrl() {
  if (self.registration && self.registration.scope) {
    return self.registration.scope;
  }
  return new URL('./', self.location.href).href;
}

function buildPwaLaunchUrl(rawUrl) {
  const scopeBase = getScopeBaseUrl();
  try {
    const baseObj = new URL(scopeBase);
    const parsed = rawUrl ? new URL(rawUrl, baseObj.href) : new URL(baseObj.href);
    if (parsed.origin === baseObj.origin) {
      if (!parsed.pathname || !parsed.pathname.startsWith(baseObj.pathname)) {
        parsed.pathname = baseObj.pathname;
      }
      parsed.searchParams.set('source', 'pwa');
      return parsed.href;
    }
    return parsed.href;
  } catch (e) {
    return scopeBase + (scopeBase.indexOf('?') === -1 ? '?source=pwa' : '&source=pwa');
  }
}

// ★ Firebase SDK 기본 클릭 핸들러보다 먼저 등록해 크롬 새 탭 열림 방지
self.addEventListener('notificationclick', function(event) {
  if (typeof event.stopImmediatePropagation === 'function') {
    event.stopImmediatePropagation();
  }
  event.notification.close();

  const rawUrl = (event.notification && event.notification.data && event.notification.data.url)
    ? event.notification.data.url
    : '';
  const targetUrl = buildPwaLaunchUrl(rawUrl);
  const scopeObj = new URL(getScopeBaseUrl());

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
      // 1순위: 이미 열려 있는 설치형 앱(standalone PWA) 창만 찾아 포커스 (일반 크롬 탭 무시)
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        try {
          const cUrl = new URL(client.url);
          if (
            cUrl.origin === scopeObj.origin &&
            cUrl.pathname.startsWith(scopeObj.pathname) &&
            cUrl.searchParams.get('source') === 'pwa' &&
            'focus' in client
          ) {
            return client.focus();
          }
        } catch (e) {}
      }
      // 2순위: 설치된 앱이 닫혀 있으면 start_url(./?source=pwa)로 WebAPK 실행
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

const messaging = firebase.messaging();

self.addEventListener('install', function(event) {
  self.skipWaiting();
});

self.addEventListener('activate', function(event) {
  event.waitUntil(self.clients.claim());
});

// 백그라운드 메시지 수신 시 1회만 알림 표시 (data 전용 페이로드 전용)
messaging.onBackgroundMessage(function(payload) {
  const data = (payload && payload.data) ? payload.data : {};
  const notif = (payload && payload.notification) ? payload.notification : {};

  // notification 필드가 이미 있으면 Firebase SDK가 자동 표시하므로 중복 생성 중단
  if (notif.title || notif.body) return;

  const title = data.title || '진리로교회 알림';
  const options = {
    body: data.body || '',
    icon: data.icon || './Icon.png',
    badge: data.badge || './Badge.png',
    tag: data.tag || 'jinriro_default_tag',
    renotify: false,
    data: {
      url: buildPwaLaunchUrl(data.link || '')
    }
  };

  return self.registration.showNotification(title, options);
});
