import { ipcMain } from 'electron';
import { createRequire } from 'node:module'
import { getWindow } from './main';
const require = createRequire(import.meta.url)
const { SerialPort } = require('serialport')

var serialport: import('serialport').SerialPort | undefined = undefined;
let serialBuffer: string = '';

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
    const newPort = new SerialPort({ path: port, baudRate: 9600 })

    newPort.on('data', (data: Buffer) => {
        serialBuffer += data.toString();

        // Check if we have complete messages (newline-terminated)
        let newlineIndex;
        while ((newlineIndex = serialBuffer.indexOf('\n')) !== -1) {
            const message = serialBuffer.substring(0, newlineIndex).trim();
            serialBuffer = serialBuffer.substring(newlineIndex + 1);

            if (message.length > 0) {
                console.log('Arduino:', message);
            }
        }
    });

    newPort.on('error', (err: Error) => {
        console.error('Serial port error:', err.message);
    });

    serialport = newPort;
}

export function disconnectSerial() {
    if (serialport) {
        serialport.close();
        serialport = undefined;
        serialBuffer = '';
    }
}

export function moveMotors({ az, el }: { az: number, el: number }) {
    if (!serialport?.isOpen) return;
    const command = `a${az}b${el}\n`;
    console.log(command)
    serialport.write(command)
}