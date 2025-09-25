import { ipcMain } from 'electron';
import { createRequire } from 'node:module'
import { getWindow } from './main';
import electron from 'vite-plugin-electron';
const require = createRequire(import.meta.url)
const { SerialPort } = require('serialport')

var serialport: import('serialport').SerialPort | undefined = undefined;

export async function listSerialPorts() {
    try {
        const ports = await SerialPort.list();
        return { 'serial-ports-list': ports };
    } catch (error) {
        console.error('Error listing serial ports:', error);
        return { 'serial-ports-list': [] };
    }
}

setInterval(() => {
    const status = serialport?.isOpen || false;
    getWindow()?.webContents.send('serial-changed', status);
}, 1000);

export function connectSerial({ }, port: string) {
    serialport = new SerialPort({ path: port, baudRate: 9600 })
}

export function disconnectSerial() {
    if (serialport) {
        serialport.close();
        serialport = undefined;
    }
}

export function moveMotors({ }, args: { az: number, el: number }) {
    serialport?.write(`a${args.az}b${args.el}`)
}