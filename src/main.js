'use strict';

const { app, BrowserWindow, shell, Menu, nativeTheme } = require('electron');
const path = require('path');

// The app always loads the live site, so website updates show up in the app.
const SITE_URL = 'https://lucafxmusicplayer.vercel.app/';
const SITE_HOST = new URL(SITE_URL).host;
const APP_NAME = 'LuciaFX Music';

let mainWindow = null;

function showLoadError(win, code, description) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${APP_NAME}</title>
<style>
  html,body{height:100%;margin:0}
  body{background:#0b0b0f;color:#f5f5f7;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
       display:flex;align-items:center;justify-content:center;text-align:center}
  .box{max-width:420px;padding:32px}
  h1{font-size:20px;font-weight:600;margin:0 0 12px}
  p{font-size:14px;line-height:1.6;color:#a1a1aa;margin:0 0 24px}
  button{background:#fff;color:#000;border:0;border-radius:999px;padding:12px 24px;font-size:14px;
         font-weight:600;cursor:pointer}
  .hint{font-size:12px;color:#52525b;margin-top:20px}
</style></head><body><div class="box">
  <h1>No connection to LuciaFX</h1>
  <p>The app could not load the website. Check your internet connection and try again.</p>
  <button onclick="location.href='${SITE_URL}'">Try again</button>
  <div class="hint">${String(code || '')} ${String(description || '')}</div>
</div></body></html>`;
  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    backgroundColor: '#0b0b0f',
    title: APP_NAME,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: process.platform !== 'darwin',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());

  mainWindow.webContents.on('did-fail-load', (event, code, description, url, isMainFrame) => {
    if (!isMainFrame) return;
    if (code === -3) return; // aborted, usually a redirect
    showLoadError(mainWindow, code, description);
  });

  // Keep the site inside the app. Open other links in the normal browser.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      if (new URL(url).hostname.endsWith(SITE_HOST)) {
        return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true } };
      }
    } catch (_) {}
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    try {
      const target = new URL(url);
      if (target.protocol === 'http:' || target.protocol === 'https:') {
        if (!target.hostname.endsWith(SITE_HOST)) {
          event.preventDefault();
          shell.openExternal(url);
        }
      }
    } catch (_) {}
  });

  mainWindow.loadURL(SITE_URL);
  mainWindow.on('closed', () => { mainWindow = null; });
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac
      ? [{
          label: APP_NAME,
          submenu: [
            { role: 'about' },
            { type: 'separator' },
            { role: 'hide' },
            { role: 'hideOthers' },
            { role: 'unhide' },
            { type: 'separator' },
            { role: 'quit' }
          ]
        }]
      : []),
    {
      label: 'File',
      submenu: [isMac ? { role: 'close' } : { role: 'quit' }]
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Reload',
          accelerator: 'CmdOrCtrl+R',
          click: () => mainWindow && mainWindow.loadURL(SITE_URL)
        },
        {
          label: 'Reload and Clear Cache',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => {
            if (!mainWindow) return;
            mainWindow.webContents.session.clearCache().then(() => mainWindow.loadURL(SITE_URL));
          }
        },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        { role: 'toggleDevTools' }
      ]
    },
    { role: 'windowMenu' },
    {
      role: 'help',
      submenu: [
        { label: 'Open Website', click: () => shell.openExternal(SITE_URL) },
        { label: 'Open in Browser', click: () => shell.openExternal(mainWindow.webContents.getURL()) }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    nativeTheme.themeSource = 'dark';
    app.setName(APP_NAME);
    buildMenu();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
