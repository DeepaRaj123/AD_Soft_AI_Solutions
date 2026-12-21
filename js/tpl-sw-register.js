/* Load this first in <head>. Starts tpl-sw.js; reloads once so the page is under its control. */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var sw = navigator.serviceWorker;
  var reload = function () { if (!sessionStorage.getItem('tplSwReload')) { sessionStorage.setItem('tplSwReload', '1'); location.reload(); } };
  if (sw.controller) sessionStorage.removeItem('tplSwReload');
  else sw.addEventListener('controllerchange', reload);
  sw.register(new URL('../tpl-sw.js', document.currentScript.src).href)
    .then(function () { return sw.ready; })
    .then(function () { if (!sw.controller) reload(); })
    .catch(function (e) { console.error('Template worker failed:', e); });
})();
