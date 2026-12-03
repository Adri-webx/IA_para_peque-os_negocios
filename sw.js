/* Service worker: guarda todos los archivos para que la app abra SIN internet.
   Cambia VERSION cada vez que modifiques archivos, para que se actualice. */
const VERSION = 'mi-negocio-ia-v15';
const ARCHIVOS = [
  './', './index.html', './manifest.json', './css/styles.css',
  './js/utils.js', './js/db.js', './js/voz.js', './js/charts.js', './js/analitica.js', './js/demo.js', './js/ia.js',
  './js/vistas/panel.js', './js/vistas/pos.js', './js/vistas/ventas.js', './js/vistas/productos.js', './js/vistas/inventario.js',
  './js/vistas/gastos.js', './js/vistas/clientes.js', './js/vistas/reportes.js', './js/vistas/asistente.js', './js/vistas/config.js', './js/app.js',
  './fonts/manrope-400.woff2', './fonts/manrope-500.woff2', './fonts/manrope-600.woff2', './fonts/manrope-700.woff2', './fonts/manrope-800.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Primero la caché (rápido y sin internet); si no está, la red.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(resp => {
      if (resp.ok && new URL(e.request.url).origin === location.origin) { const copia = resp.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); }
      return resp;
    }).catch(() => e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
  );
});
