/// <reference types="vite-plugin-electron/electron-env" />

declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * The built directory structure
     *
     * ```tree
     * ├─┬─┬ dist
     * │ │ └── index.html
     * │ │
     * │ ├─┬ dist-electron
     * │ │ ├── main.js
     * │ │ └── preload.js
     * │
     * ```
     */
    APP_ROOT: string
    /** /dist/ or /public/ */
    VITE_PUBLIC: string
  }
}

// Used in Renderer process, expose in `preload.ts`
interface Window {
  ipcRenderer: {
    /** Returns a function that removes the listener */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    on(channel: string, listener: (event: unknown, ...args: any[]) => void): () => void
    send(channel: string, ...args: unknown[]): void
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    invoke(channel: string, ...args: unknown[]): Promise<any>
  }
}
