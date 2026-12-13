const { activeRect, step } = require('./play.cjs');
const path = require('node:path');
const { BrowserWindow, ipcMain, screen, app } = require('electron');

module.exports = function attachRoamer(main) {
  let pet, snapshot, timer, pinned = false, hover = false, quitting = false;
  const width = 178, height = 146;
  let playful = false, started = 0, pose = 'walk', rect, refreshAt = 0;
  function setPose(next) {
    if (pose !== next) { pose = next; send(); }
  }
  function send() {
    if (pet && snapshot) pet.webContents.send('pet:frame', { ...snapshot, pinned, playful, pose });
  }
  function showHome() {
    if (main.isDestroyed()) return;
    main.restore();
    main.show();
    main.focus();
  }
  function toggle(event) {
    if (event.sender !== main.webContents || !snapshot) return false;
    if (pet) { pet.close(); return false; }
    pinned = Boolean(snapshot.reducedMotion);
    playful = false;
    pose = 'walk';
    rect = null;
    hover = false;
    const area = screen.getDisplayMatching(main.getBounds()).workArea;
    pet = new BrowserWindow({
      width, height, x: area.x + 18, y: area.y + area.height - height - 12,
      show: false, frame: false, transparent: true, resizable: false,
      hasShadow: false, alwaysOnTop: true, skipTaskbar: true,
      webPreferences: {
        preload: path.join(__dirname, 'roamer-preload.cjs'), sandbox: true,
        nodeIntegration: false, contextIsolation: true
      }
    });
    const win = pet;
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', e => e.preventDefault());
    win.once('ready-to-show', () => { send(); win.showInactive(); });
    win.on('closed', () => {
      clearInterval(timer);
      pet = null;
      if (!quitting && !main.isVisible()) showHome();
    });
    win.loadFile(path.join(__dirname, 'roamer.html'));
    let dx = 2, dy = -1, restUntil = 0;
    timer = setInterval(() => {
      if (pinned || hover || snapshot.reducedMotion || snapshot.dead) return;
      if (playful) {
        const now = Date.now();
        const elapsed = (now - started) % 42000;
        const mode = snapshot.still ? 'rest' : elapsed < 7000 ? 'chase' : elapsed < 29000 ? 'perch' : 'rest';
        if (mode === 'perch' && now >= refreshAt) {
          refreshAt = now + 2200;
          activeRect(screen, main, win).then(next => { if (win === pet && playful) rect = next; });
        }
        const bounds = win.getBounds();
        const target = step(bounds, screen.getDisplayMatching(bounds).workArea, mode,
          mode === 'chase' ? screen.getCursorScreenPoint() : null, rect);
        if (target.x !== bounds.x || target.y !== bounds.y) win.setPosition(target.x, target.y);
        setPose(target.pose);
        return;
      }
      if (snapshot.still || Date.now() < restUntil) return;
      const { x, y } = win.getBounds();
      const a = screen.getDisplayMatching(win.getBounds()).workArea;
      const right = a.x + a.width - width, bottom = a.y + a.height - height;
      if (x + dx > right || x + dx < a.x) dx *= -1;
      if (y + dy > bottom || y + dy < a.y) dy *= -1;
      if (Math.random() < 0.006) {
        restUntil = Date.now() + 3500;
        if (Math.random() < 0.5) dy *= -1;
      }
      win.setPosition(Math.min(right, Math.max(a.x, x + dx)), Math.min(bottom, Math.max(a.y, y + dy)));
    }, 60);
    return true;
  }
  function update(event, data) {
    if (event.sender !== main.webContents || !data?.image?.startsWith('data:image/png;base64,')) return;
    snapshot = data;
    send();
  }
  function action(event, id) {
    if (event.sender !== pet?.webContents) return;
    if (id === 'play' && !snapshot.reducedMotion && !snapshot.dead) {
      playful = !playful;
      started = Date.now();
      refreshAt = 0;
      pinned = false;
      pose = 'walk';
      send();
    }
    if (id === 'pause') { pinned = !pinned; send(); }
    if (id === 'close') pet.close();
    if (id === 'home') showHome();
    if (id === 'hover' || id === 'leave') hover = id === 'hover';
  }
  const quit = () => { quitting = true; };
  app.on('before-quit', quit);
  for (const event of ['hide', 'show', 'minimize', 'restore']) {
    main.on(event, () => main.webContents.send('pet:away', !main.isVisible() || main.isMinimized()));
  }
  main.on('close', e => {
    if (pet && !quitting) { e.preventDefault(); main.hide(); }
  });
  ipcMain.handle('pet:toggle', toggle);
  ipcMain.on('pet:update', update);
  ipcMain.on('pet:action', action);
  main.once('closed', () => {
    quitting = true;
    pet?.destroy();
    ipcMain.removeHandler('pet:toggle');
    ipcMain.off('pet:update', update);
    ipcMain.off('pet:action', action);
    app.off('before-quit', quit);
  });
};
