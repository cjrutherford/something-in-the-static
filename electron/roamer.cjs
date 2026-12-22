const { activeRect, step, clampBounds, resizeAnchored, ROAMER_COMPACT, ROAMER_EXPANDED } = require('./play.cjs');
const path = require('node:path');
const { BrowserWindow, ipcMain, screen, app, Tray, Menu } = require('electron');

const ALLOWED_CARE = new Set(['warm', 'feed', 'clean', 'pet_tap', 'sleep', 'train']);
const TRAY_ICON = path.join(__dirname, '..', 'build', 'icon.png');

module.exports = function attachRoamer(main) {
  let pet, tray, snapshot, timer, pinned = false, hover = false, expanded = false, quitting = false;
  let playful = false, started = 0, pose = 'walk', rect, refreshAt = 0, restUntil = 0;

  function currentSize() {
    return expanded ? ROAMER_EXPANDED : ROAMER_COMPACT;
  }
  function setPose(next) {
    if (pose !== next) { pose = next; send(); }
  }
  function broadcastState(open) {
    if (!main.isDestroyed()) main.webContents.send('pet:state', { open: Boolean(open) });
  }
  function requestSnapshot() {
    if (!main.isDestroyed()) main.webContents.send('pet:request-snapshot');
  }
  function send() {
    if (pet && !pet.isDestroyed() && snapshot) {
      pet.webContents.send('pet:frame', { ...snapshot, pinned, playful, pose, expanded });
    }
  }
  function setInteractive(win, active) {
    if (!win || win.isDestroyed()) return;
    const interactive = Boolean(active) || expanded;
    try {
      if (interactive) win.setIgnoreMouseEvents(false);
      else win.setIgnoreMouseEvents(true, { forward: true });
    } catch {}
  }
  function showHome() {
    if (main.isDestroyed()) return;
    if (main.isMinimized()) main.restore();
    main.show();
    main.focus();
  }
  function updateTrayMenu() {
    if (!tray) return;
    try {
      tray.setToolTip(snapshot?.name || 'Floating Companion');
      tray.setContextMenu(Menu.buildFromTemplate([
        { label: 'Show Sanctuary', click: () => showHome() },
        {
          label: pinned ? 'Roam' : 'Pin',
          click: () => {
            pinned = !pinned;
            send();
            updateTrayMenu();
          }
        },
        { label: 'Close Floating Companion', click: () => { if (pet && !pet.isDestroyed()) pet.close(); } },
        { type: 'separator' },
        { label: 'Quit', click: () => { quitting = true; app.quit(); } }
      ]));
    } catch {}
  }
  function createTray() {
    if (tray) { updateTrayMenu(); return; }
    try {
      tray = new Tray(TRAY_ICON);
      tray.on('click', () => showHome());
      updateTrayMenu();
    } catch {
      tray = null;
    }
  }
  function destroyTray() {
    if (!tray) return;
    try { tray.destroy(); } catch {}
    tray = null;
  }

  function toggle(event) {
    if (event.sender !== main.webContents) return false;
    if (pet && !pet.isDestroyed()) { pet.close(); return false; }
    if (!snapshot) requestSnapshot();

    pinned = Boolean(snapshot?.reducedMotion);
    playful = false;
    expanded = false;
    pose = 'walk';
    rect = null;
    hover = false;
    restUntil = 0;

    const area = screen.getDisplayMatching(main.getBounds()).workArea;
    const size = currentSize();
    const startBounds = clampBounds({
      x: area.x + 18,
      y: area.y + area.height - size.height - 12,
      width: size.width,
      height: size.height
    }, area);

    pet = new BrowserWindow({
      ...startBounds,
      backgroundColor: '#00000000',
      show: false,
      frame: false,
      transparent: true,
      resizable: false,
      hasShadow: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      webPreferences: {
        preload: path.join(__dirname, 'roamer-preload.cjs'),
        sandbox: true,
        nodeIntegration: false,
        contextIsolation: true
      }
    });
    const win = pet;
    try { win.setAlwaysOnTop(true, 'floating'); } catch {}
    try { win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true }); } catch {}
    try { win.setIgnoreMouseEvents(true, { forward: true }); } catch {}

    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', e => e.preventDefault());
    win.once('ready-to-show', () => {
      send();
      win.showInactive();
    });
    win.on('closed', () => {
      clearInterval(timer);
      if (pet === win) pet = null;
      expanded = false;
      hover = false;
      destroyTray();
      broadcastState(false);
      if (!quitting && !main.isDestroyed() && !main.isVisible()) showHome();
    });

    createTray();
    broadcastState(true);
    win.loadFile(path.join(__dirname, 'roamer.html'));

    let dx = 2, dy = -1;
    timer = setInterval(() => {
      if (!win || win.isDestroyed() || !snapshot || pinned || hover || expanded || snapshot.reducedMotion || snapshot.dead) return;
      const sizeNow = currentSize();
      if (playful) {
        const now = Date.now();
        const elapsed = (now - started) % 42000;
        const mode = snapshot.still ? 'rest' : elapsed < 7000 ? 'chase' : elapsed < 29000 ? 'perch' : 'rest';
        if (mode === 'perch' && now >= refreshAt) {
          refreshAt = now + 2200;
          activeRect(screen, main, win).then(next => { if (win === pet && playful) rect = next; });
        }
        const bounds = win.getBounds();
        const workArea = screen.getDisplayMatching(bounds).workArea;
        const target = step(
          { x: bounds.x, y: bounds.y, width: sizeNow.width, height: sizeNow.height },
          workArea,
          mode,
          mode === 'chase' ? screen.getCursorScreenPoint() : null,
          rect
        );
        if (target.x !== bounds.x || target.y !== bounds.y || bounds.width !== sizeNow.width || bounds.height !== sizeNow.height) {
          win.setBounds(clampBounds({ x: target.x, y: target.y, width: sizeNow.width, height: sizeNow.height }, workArea));
        }
        setPose(target.pose);
        return;
      }
      if (snapshot.still || Date.now() < restUntil) return;
      const bounds = win.getBounds();
      const a = screen.getDisplayMatching(bounds).workArea;
      const right = a.x + a.width - sizeNow.width;
      const bottom = a.y + a.height - sizeNow.height;
      if (bounds.x + dx > right || bounds.x + dx < a.x) dx *= -1;
      if (bounds.y + dy > bottom || bounds.y + dy < a.y) dy *= -1;
      if (Math.random() < 0.006) {
        restUntil = Date.now() + 3500;
        if (Math.random() < 0.5) dy *= -1;
      }
      win.setBounds(clampBounds({ x: bounds.x + dx, y: bounds.y + dy, width: sizeNow.width, height: sizeNow.height }, a));
    }, 60);
    return true;
  }

  function ready(event) {
    if (event.sender !== pet?.webContents) return;
    if (snapshot) send();
    else requestSnapshot();
  }
  function update(event, data) {
    if (event.sender !== main.webContents || !data?.image?.startsWith('data:image/png;base64,')) return;
    snapshot = data;
    if (tray && snapshot.name) {
      try { tray.setToolTip(snapshot.name); } catch {}
    }
    send();
  }
  function action(event, id) {
    if (event.sender !== pet?.webContents) return;
    if (id === 'play' && snapshot && !snapshot.reducedMotion && !snapshot.dead) {
      playful = !playful;
      started = Date.now();
      refreshAt = 0;
      pinned = false;
      pose = 'walk';
      send();
      updateTrayMenu();
    }
    if (id === 'pause') {
      pinned = !pinned;
      send();
      updateTrayMenu();
    }
    if (id === 'close' && pet && !pet.isDestroyed()) pet.close();
    if (id === 'home') showHome();
    if (id === 'hover' || id === 'leave') hover = id === 'hover';
  }
  function interactive(event, active) {
    if (event.sender !== pet?.webContents) return;
    hover = Boolean(active);
    setInteractive(pet, active);
  }
  function drag(event, delta) {
    if (event.sender !== pet?.webContents || !pet || pet.isDestroyed() || !delta) return;
    const dx = Number(delta.dx);
    const dy = Number(delta.dy);
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    restUntil = Date.now() + 2500;
    const size = currentSize();
    const cur = pet.getBounds();
    const nextBounds = {
      x: Math.round(cur.x + dx),
      y: Math.round(cur.y + dy),
      width: size.width,
      height: size.height
    };
    const matchDisplay = screen.getDisplayMatching(nextBounds);
    let targetDisplay = matchDisplay;
    try {
      const cursorDisplay = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
      if (cursorDisplay && matchDisplay && cursorDisplay.id !== matchDisplay.id) {
        targetDisplay = cursorDisplay;
      }
    } catch {}
    pet.setBounds(clampBounds(nextBounds, targetDisplay.workArea));
  }
  function expand(event, next) {
    if (event.sender !== pet?.webContents || !pet || pet.isDestroyed()) return;
    const nextExpanded = Boolean(next);
    if (expanded === nextExpanded) {
      setInteractive(pet, expanded || hover);
      send();
      return;
    }
    expanded = nextExpanded;
    const cur = pet.getBounds();
    const area = screen.getDisplayMatching(cur).workArea;
    const nextBounds = resizeAnchored(cur, currentSize(), area);
    try { pet.setResizable(true); } catch {}
    pet.setBounds(nextBounds);
    try { pet.setResizable(false); } catch {}
    setInteractive(pet, expanded || hover);
    send();
  }
  function care(event, actionName) {
    if (event.sender !== pet?.webContents || main.isDestroyed()) return;
    const key = typeof actionName === 'string' ? actionName : actionName?.action;
    if (!ALLOWED_CARE.has(key)) return;
    const now = Date.now();
    main.webContents.send('pet:care', {
      action: key,
      id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
      time: now
    });
  }
  function feedback(event, msg) {
    if (event.sender !== main.webContents || !pet || pet.isDestroyed() || msg == null) return;
    pet.webContents.send('pet:feedback', String(msg));
  }

  const quit = () => { quitting = true; };
  app.on('before-quit', quit);
  for (const event of ['hide', 'show', 'minimize', 'restore']) {
    main.on(event, () => {
      if (!main.isDestroyed()) main.webContents.send('pet:away', !main.isVisible() || main.isMinimized());
    });
  }
  main.on('close', e => {
    if (pet && !quitting) { e.preventDefault(); main.hide(); }
  });

  ipcMain.handle('pet:toggle', toggle);
  ipcMain.on('pet:ready', ready);
  ipcMain.on('pet:update', update);
  ipcMain.on('pet:action', action);
  ipcMain.on('pet:interactive', interactive);
  ipcMain.on('pet:drag', drag);
  ipcMain.on('pet:expand', expand);
  ipcMain.on('pet:care', care);
  ipcMain.on('pet:feedback', feedback);

  main.once('closed', () => {
    quitting = true;
    destroyTray();
    pet?.destroy();
    ipcMain.removeHandler('pet:toggle');
    ipcMain.off('pet:ready', ready);
    ipcMain.off('pet:update', update);
    ipcMain.off('pet:action', action);
    ipcMain.off('pet:interactive', interactive);
    ipcMain.off('pet:drag', drag);
    ipcMain.off('pet:expand', expand);
    ipcMain.off('pet:care', care);
    ipcMain.off('pet:feedback', feedback);
    app.off('before-quit', quit);
  });
};
