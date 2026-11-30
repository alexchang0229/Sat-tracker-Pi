import { useEffect, useState } from 'react'
import './App.css'
import Settings from './components/Settings/Settings'
import { IconButton } from '@mui/material'
import SidePanel from './components/SidePanel'
import Map from './components/Map/Map'
import SettingsIcon from '@mui/icons-material/Settings';

function App() {
  const [isSerialConnected, setIsSerialConnected] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  useEffect(() => {
    return window.ipcRenderer.on("serial-changed", (_event, status) => {
      setIsSerialConnected(status)
    })
  }, [])

  return (
    <div className="flex h-lvh w-lvw overflow-hidden">
      <IconButton onClick={() => setIsSettingsOpen(true)} style={{ position: "absolute", top: "20px", right: "20px", zIndex: 10, color: "white" }}>
        <SettingsIcon fontSize="large" />
      </IconButton >
      <SidePanel />
      <Map />
      {
        isSettingsOpen ? <Settings
          isSerialConnected={isSerialConnected}
          isSettingsOpen={isSettingsOpen}
          setIsSettingsOpen={setIsSettingsOpen} /> : null
      }
    </div>
  )
}

export default App
