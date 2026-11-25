import { ipcRenderer, contextBridge, IpcRendererEvent } from 'electron'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Listener = (event: IpcRendererEvent, ...args: any[]) => void

contextBridge.exposeInMainWorld('ipcRenderer', {
  /**
   * Subscribes to a channel and returns a function that unsubscribes.
   * (The listener is wrapped here, so passing it to ipcRenderer.off later would not match.)
   */
  on(channel: string, listener: Listener) {
    const wrapped: Listener = (event, ...args) => listener(event, ...args)
    ipcRenderer.on(channel, wrapped)
    return () => {
      ipcRenderer.off(channel, wrapped)
    }
  },
  send(channel: string, ...args: unknown[]) {
    ipcRenderer.send(channel, ...args)
  },
  invoke(channel: string, ...args: unknown[]) {
    return ipcRenderer.invoke(channel, ...args)
  },
})
