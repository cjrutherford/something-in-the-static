const { app, ipcMain, safeStorage, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

module.exports = function register(getWindow) {
  const scheme = 'com.aetheria.vpet';
  const file = path.join(app.getPath('userData'), 'sanctuary.session');
  let pending, memory, ready;
  function deliver() {
    if (pending && ready && ready === getWindow()?.webContents && !ready.isDestroyed()) {
      ready.send('sanctuary:callback', { url: pending });
      pending = undefined;
    }
  }
  function receive(args) {
    const url = args.find(arg => arg.startsWith(scheme + '://auth/callback?'));
    if (!url) return;
    pending = url;
    deliver();
  }
  app.on('open-url', (e, url) => { e.preventDefault(); receive([url]); });
  app.on('second-instance', (_, args) => receive(args));
  receive(process.argv);
  app.whenReady().then(() => {
    if (app.isPackaged) app.setAsDefaultProtocolClient(scheme);
  });
  function handle(name, fn) {
    ipcMain.handle('sanctuary:' + name, (event, data) => {
      if (event.sender !== getWindow()?.webContents || event.senderFrame !== event.sender.mainFrame ||
        !event.senderFrame.url.startsWith('aetheria://bundle/index.html')) throw new Error('Unknown renderer');
      return fn(event.sender, data);
    });
  }
  function secure() {
    return safeStorage.isEncryptionAvailable() &&
      (process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text');
  }
  handle('ready', sender => { ready = sender; deliver(); });
  handle('read', () => {
    if (!secure() || !fs.existsSync(file)) return { value: memory };
    try { return { value: safeStorage.decryptString(fs.readFileSync(file)) }; }
    catch { return {}; }
  });
  handle('write', (_, { value }) => {
    if (!secure()) {
      memory = value;
      fs.rmSync(file, { force: true });
      return;
    }
    fs.writeFileSync(file + '.tmp', safeStorage.encryptString(value), { mode: 0o600 });
    fs.renameSync(file + '.tmp', file);
  });
  handle('open', (_, { url }) => {
    if (!url.startsWith('https://optimistic-tanuki.com/api/oauth/authorize?')) throw new Error('Unknown issuer');
    return shell.openExternal(url);
  });
};
