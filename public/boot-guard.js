// Early boot guard, loaded before the app module.
//
// Kept as an external same-origin script so the production CSP can use
// `script-src 'self'` instead of allowing unsafe-inline scripts.
(function () {
  function showBootError() {
    var app = document.getElementById('app');
    if (!app || app.dataset.booted === 'true' || app.children.length > 0) return;
    app.innerHTML =
      '<div role="alert" aria-live="assertive" style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#07090e;padding:20px;z-index:9999;font-family:monospace;">' +
      '<div style="max-width:520px;border:1px solid #f43f5e;border-radius:16px;padding:20px;background:#0d1422;color:#f8fafc;">' +
      '<h1 style="font-size:1.05rem;color:#f43f5e;margin-bottom:10px;">SOMETHING IN THE STATIC FAILED TO BOOT</h1>' +
      '<p style="font-size:0.85rem;color:#cbd5e1;line-height:1.5;">A startup error stopped the sanctuary from loading. Reload the page, and if it persists, check the browser console for the exact error.</p>' +
      '<button type="button" id="bootRetryBtn" style="margin-top:14px;min-height:44px;padding:10px 16px;border-radius:10px;border:1px solid #38bdf8;background:#0ea5e9;color:#fff;font-weight:700;cursor:pointer;">RELOAD SANCTUARY</button>' +
      '</div></div>';
    var retry = document.getElementById('bootRetryBtn');
    if (retry) {
      retry.addEventListener('click', function () {
        window.location.reload();
      });
      retry.focus();
    }
  }

  window.addEventListener('error', showBootError);
  window.addEventListener('unhandledrejection', showBootError);
  setTimeout(showBootError, 10000);
})();
