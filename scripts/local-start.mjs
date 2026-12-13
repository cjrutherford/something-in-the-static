// Test servers only. Drive the same button a new offline player uses, before
// the existing gameplay suites wait for a mounted HUD.
export function localStartFixture(filePath, body) {
  if (!filePath.endsWith('boot-guard.js')) return body;
  return Buffer.concat([body, Buffer.from(`
    const firstVisit = new MutationObserver(() => {
      const local = document.querySelector('#startLocal:enabled');
      if (!local || !document.querySelector('#startAccount:enabled')) return;
      firstVisit.disconnect();
      document.documentElement.dataset.startChoice = 'local';
      local.click();
    });
    firstVisit.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] });
  `)]);
}
