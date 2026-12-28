/* Service worker registration, update bar, version display, install button. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  let reg = null, updating = false, installEvent = null;

  function showVersion() {
    const sw = reg && reg.active;
    if (!sw) return;
    const ch = new MessageChannel();
    ch.port1.onmessage = e => { $('version').textContent = e.data; };
    sw.postMessage('GET_VERSION', [ch.port2]);
  }
  $('helpBtn').addEventListener('click', () => { showVersion(); $('help').showModal(); });
  $('helpClose').addEventListener('click', () => $('help').close());

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; $('installBtn').hidden = false; });
  $('installBtn').addEventListener('click', () => { if (installEvent) installEvent.prompt(); installEvent = null; $('installBtn').hidden = true; });

  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  const offer = () => { if (reg.waiting && navigator.serviceWorker.controller) $('update').hidden = false; };
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
    reg = r; offer();
    r.addEventListener('updatefound', () => { const w = r.installing; if (w) w.addEventListener('statechange', offer); });
    const check = () => r.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    setInterval(check, 30 * 60 * 1000);
  }).catch(err => console.error('Service worker failed', err));
  $('updateBtn').addEventListener('click', () => { if (reg.waiting) { updating = true; reg.waiting.postMessage('SKIP_WAITING'); } });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });
})();
