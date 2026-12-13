const { app, BrowserWindow, Menu, session, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// PDF / Excel downloads are saved straight into the Downloads folder
const taken = new Set();
function freePath(name) {
  const p = path.parse(name);
  const dir = app.getPath('downloads');
  let file = path.join(dir, name), i = 1;
  while (fs.existsSync(file) || taken.has(file)) file = path.join(dir, `${p.name} (${i++})${p.ext}`);
  taken.add(file);
  return file;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 800, show: false,
    title: 'Sailor Report Center',
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });
  win.on('page-title-updated', e => e.preventDefault()); // keep the app name in the title bar
  win.maximize();
  win.show();
  win.loadFile('index.html');
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) { shell.openExternal(url); return { action: 'deny' }; }
    return { action: 'allow' };
  });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    session.defaultSession.on('will-download', (event, item) => {
      const file = freePath(item.getFilename());
      item.setSavePath(file);
      item.once('done', (e, state) => {
        taken.delete(file);
        if (state === 'completed') shell.showItemInFolder(file);
      });
    });
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
