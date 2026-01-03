import { app, BrowserWindow, ipcMain } from 'electron';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { connectSerial, disconnectSerial, listSerialPorts } from './serialControl';
import { readFileSync } from 'fs';
import { join } from 'path';
import { upcomingPasses, TLEEntry } from './findPasses';
import { scheduleNextPass } from './takePass';
import { currentTime } from './timeUtils';
import { addSatellite, getSatellites, saveConfig, updateAllTLEs, deleteSatellite } from './satelliteManager';

export interface TimeConfig {
  useSimulatedTime: boolean;
  simulatedStartDate: string;
  simulatedTimeSpeed: number;
}

export interface StationConfig {
  name: string;
  lat: number;
  lon: number;
  height: number;
  minElevation: number;
}

export interface ConfigData {
  time: TimeConfig;
  station: StationConfig;
  satTLEs: TLEEntry[];
}

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

process.env.APP_ROOT = path.join(__dirname, '..');

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron');
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist');

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST;

let win: BrowserWindow | null;

export function getWindow() {
  return win;
}

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'satellite_antenna.png'),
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
  // Save satellite cache to config.json before quitting
  saveConfig();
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

export function readConfigs(): ConfigData {
  // In production, config.json is in extraResources (process.resourcesPath)
  // In development, it's in the interface directory
  const filePath = app.isPackaged
    ? join(process.resourcesPath, 'config.json')
    : join(__dirname, '../config.json');
  const configData = JSON.parse(readFileSync(filePath, 'utf-8')) as ConfigData;
  return configData;
}

/**
 * Broadcasts updated satellites to all renderer processes
 */
export function broadcastSatellitesChanged() {
  const satellites = getSatellites();
  win?.webContents.send('satellites-changed', satellites);
  console.log('Broadcast satellites-changed event with', satellites.length, 'satellites');
}

/**
 * Broadcasts updated upcoming passes to all renderer processes
 */
export async function broadcastPassesChanged() {
  const satellites = getSatellites();
  const passes = await upcomingPasses(satellites);
  win?.webContents.send('passes-changed', passes);
  console.log('Broadcast passes-changed event with', passes.length, 'passes');
}

// Re-export currentTime for use in other modules
export { currentTime };

app.whenReady().then(() => {
  createWindow();
  ipcMain.handle('get-config', async () => {
    const config = readConfigs();
    // Return config with in-memory satellites instead of file satellites
    return {
      ...config,
      satTLEs: getSatellites()
    };
  });
  ipcMain.handle('upcoming-passes', async () => {
    const satellites = getSatellites();
    const passes = await upcomingPasses(satellites);
    return passes;
  });
  ipcMain.handle('list-serial-ports', listSerialPorts);
  ipcMain.on('serial-changed', (event, status) => {
    win?.webContents.send('serial-changed', status);
  });
  ipcMain.handle('connect-serial', connectSerial);
  ipcMain.handle('disconnect-serial', disconnectSerial);
  ipcMain.handle('schedule-next-pass', scheduleNextPass);
  ipcMain.handle('get-current-time', () => {
    return currentTime().toISO();
  });
  ipcMain.handle('add-satellite', async (_event, satelliteId: string) => {
    return await addSatellite(satelliteId);
  });
  ipcMain.handle('update-all-tles', async () => {
    return await updateAllTLEs();
  });
  ipcMain.handle('delete-satellite', async (_event, satelliteName: string) => {
    return await deleteSatellite(satelliteName);
  });
  ipcMain.handle('save-config', async () => {
    saveConfig();
    return { success: true };
  });

  // Start automated satellite tracking on app startup
  scheduleNextPass();
});
