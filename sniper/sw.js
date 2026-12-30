const CACHE_NAME = 'siwoo-sniper-hunt-v3';
const ASSETS = [
  './',
  './index.html',
  './world_3d.js',
  './pbr_textures.js',
  './shaders_env.js',
  './ballistics_3d.js',
  './animals_3d.js',
  './weapons_3d.js',
  './game_core.js',
  './audio_sfx.js',
  './remote_sync.js',
  './controller_ui.js',
  './manifest.json',
  './lib/three.module.min.js',
  './lib/peerjs.min.js',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).catch(() => cached))
  );
});
