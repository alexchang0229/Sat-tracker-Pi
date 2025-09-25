import { useEffect, useState } from 'react'

interface Port {
    friendlyName: string
    manufacturer: string
    path: string
}

const useGetSerialPorts = () => {
    const [serialPorts, setSerialPorts] = useState<Port[]>([])
    useEffect(() => {
        /* These are the names that you into the preload file */
        if (!window.ipcRenderer) return
        window.ipcRenderer.invoke("list-serial-ports").then(res => setSerialPorts(res["serial-ports-list"]))
    }, [])
    return serialPorts
}

export default useGetSerialPorts