const { app, BrowserWindow, Menu, shell, protocol, net } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// Wayland compositors reserve absolute window positioning. Use XWayland where available.
if (process.platform === 'linux' && process.env.DISPLAY && !app.commandLine.hasSwitch('ozone-platform')) app.commandLine.appendSwitch('ozone-platform', 'x11');
if (process.platform === 'linux' && !app.commandLine.hasSwitch('enable-transparent-visuals')) app.commandLine.appendSwitch('enable-transparent-visuals');
const APP_NAME = 'Something in the Static';
// Pre-rebrand data directory. Electron derives userData from app.setName(), so
// renaming the product without pinning this path would point the app at an
// empty profile and look like total save loss. Branding must never move data.
const LEGACY_USER_DATA_DIR = 'Aetheria V-Pet Neo';
const APP_SCHEME = 'aetheria';
const DIST = path.join(__dirname, '..', 'dist-desktop');

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true
    }
  }
]);

app.setName(APP_NAME);
app.setPath('userData', path.join(app.getPath('appData'), LEGACY_USER_DATA_DIR));
app.setAppUserModelId('com.aetheria.vpet.desktop');

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 900,
    minHeight: 640,
    backgroundColor: '#07090e',
    title: APP_NAME,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      spellcheck: false
    }
  });

  require('./roamer.cjs')(win);
  win.loadURL(`${APP_SCHEME}://bundle/index.html`);

  win.once('ready-to-show', () => {
    win.show();
    win.focus();
  });

  // Keep external links in the system browser. Same-origin windows (pop-outs
  // and the Document PiP fallback) are allowed to open as real windows.
  win.webContents.on('did-fail-load', (event, code, description, url) => {
    console.error(`[desktop] failed to load ${url}: ${code} ${description}`);
  });
  win.webContents.on('console-message', (event, level, message) => {
    if (level >= 3) console.error(`[desktop console] ${message}`);
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!url || url === 'about:blank' || url.startsWith(`${APP_SCHEME}://`) || url.startsWith('file://')) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 460,
          height: 700,
          minWidth: 320,
          minHeight: 420,
          backgroundColor: '#07090e',
          alwaysOnTop: true,
          autoHideMenuBar: true,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            backgroundThrottling: false
          }
        }
      };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(`${APP_SCHEME}://`)) return;
    event.preventDefault();
    shell.openExternal(url);
  });

  return win;
}

let mainWindow = null;
require('./sanctuary.cjs')(() => mainWindow);

app.whenReady().then(() => {
  protocol.handle(APP_SCHEME, (request) => {
    try {
      const url = new URL(request.url);
      let pathname = decodeURIComponent(url.pathname || '/');
      if (!pathname || pathname === '/') pathname = '/index.html';
      const filePath = path.join(DIST, pathname);
      if (filePath !== DIST && !filePath.startsWith(DIST + path.sep)) {
        return new Response('Forbidden', { status: 403, headers: { 'content-type': 'text/plain' } });
      }
      return net.fetch(pathToFileURL(filePath).toString());
    } catch (error) {
      return new Response(`Not found: ${error?.message || error}`, {
        status: 404,
        headers: { 'content-type': 'text/plain' }
      });
    }
  });

  Menu.setApplicationMenu(null);
  mainWindow = createWindow();

  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
