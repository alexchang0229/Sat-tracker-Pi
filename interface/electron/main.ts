import { app, BrowserWindow, ipcMain } from 'electron';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { connectSerial, disconnectSerial, isSerialConnected, listSerialPorts, moveMotors } from './serialControl';
import { readFileSync } from 'fs';
import { join } from 'path';
import { upcomingPasses } from './findPasses';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

process.env.APP_ROOT = path.join(__dirname, '..');

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron');
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist');

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST;

let win: BrowserWindow | null;

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      nodeIntegration: true,
    },
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(RENDERER_DIST, 'index.html'));
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
    win = null;
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.whenReady().then(() => {
  createWindow();
  ipcMain.handle('get-tles', async () => {
    const filePath = join(__dirname, '../tles.json');
    const tleData = JSON.parse(readFileSync(filePath, 'utf-8'));
    return tleData;
  });
  ipcMain.handle('upcoming-passes', async () => {
    const filePath = join(__dirname, '../tles.json');
    const tleData = JSON.parse(readFileSync(filePath, 'utf-8'));
    const passes = await upcomingPasses(tleData);
    return passes;
  });
  ipcMain.handle('list-serial-ports', listSerialPorts);
  ipcMain.handle('move-motors', moveMotors);
  ipcMain.handle('is-serial-connected', isSerialConnected);
  ipcMain.handle('connect-serial', connectSerial);
  ipcMain.handle('disconnect-serial', disconnectSerial);
});
