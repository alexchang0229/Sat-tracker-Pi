import { useEffect, useState } from 'react'
import './App.css'
import Settings from './components/Settings/Settings'
import { IconButton } from '@mui/material'
import UpcomingPasses from './components/UpcomingPasses'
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
    <>
      <IconButton onClick={() => setIsSettingsOpen(true)} style={{ position: "absolute", top: "20px", right: "20px", zIndex: 10, color: "white" }}>
        <SettingsIcon fontSize="large" />
      </IconButton >
      <UpcomingPasses />
      <Map />
      {
        isSettingsOpen ? <Settings
          isSerialConnected={isSerialConnected}
          isSettingsOpen={isSettingsOpen}
          setIsSettingsOpen={setIsSettingsOpen} /> : null
      }
    </>
  )
}

export default App
