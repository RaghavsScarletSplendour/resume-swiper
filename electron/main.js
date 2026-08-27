import { app, BrowserWindow, shell, Menu } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { startServer } from '../server.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = 3001;
const APP_URL = `http://localhost:${PORT}`;

// Resume folders live in the user's Documents so they're easy to find and writable.
const DATA_DIR = path.join(app.getPath('documents'), 'ResumeSwiper');

// The built frontend (vite build output). Packaged inside the app resources.
const STATIC_DIR = path.join(__dirname, '..', 'dist');

let mainWindow = null;

async function createWindow() {
  await startServer({ dataDir: DATA_DIR, port: PORT, staticDir: STATIC_DIR });

  mainWindow = new BrowserWindow({
    width: 1100,
    height: 850,
    minWidth: 700,
    minHeight: 600,
    backgroundColor: '#111418',
    title: 'Resume Swiper',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Open external links in the default browser, not in-app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Minimal menu with a shortcut to open the resume folders.
  const menu = Menu.buildFromTemplate([
    {
      label: 'File',
      submenu: [
        {
          label: 'Open Resume Folder',
          click: () => shell.openPath(DATA_DIR),
        },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
  ]);
  Menu.setApplicationMenu(menu);

  mainWindow.loadURL(APP_URL);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
