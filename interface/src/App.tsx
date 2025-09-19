import { useEffect, useState } from 'react'
import './App.css'
import SerialPortSelect from './components/SerialPortSelect'
import Settings from './components/Settings'
import { IconButton } from '@mui/material'
import UpcomingPasses from './components/UpcomingPasses'

function App() {
  const [elevation, setElevation] = useState(0)
  const [azimuth, setAzimuth] = useState(0)
  const [isSerialConnected, setIsSerialConnected] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  useEffect(() => {
    window.ipcRenderer.invoke("is-serial-connected").then(res => setIsSerialConnected(res))
  }, [])

  const handleSubmit = () => {
    window.ipcRenderer.invoke("move-motors", { az: azimuth, el: elevation })
  }

  return (
    <>
      <IconButton onClick={() => setIsSettingsOpen(true)} style={{ fontSize: "3em", padding: 0, position: "absolute", top: "10px", right: "10px" }}><div style={{ position: "relative", top: "-0.05em", right: "-0.02em" }}>⚙️</div></IconButton >
      <h1>Vite + React</h1>
      <div className="card">
        <SerialPortSelect isSerialConnected={isSerialConnected} />
        <UpcomingPasses />
        <div style={{ display: "flex", gap: "10px" }}>
          <input type='number' value={elevation} onChange={(e) => setElevation(e.target.valueAsNumber)} />
          <input type='number' value={azimuth} onChange={(e) => setAzimuth(e.target.valueAsNumber)} />
        </div>
        <button onClick={handleSubmit}>
          submit
        </button>
        <p>
          Edit <code>src/App.tsx</code> and save to test HMR
        </p>
      </div>
      {isSettingsOpen ? <Settings isSettingsOpen={isSettingsOpen} setIsSettingsOpen={setIsSettingsOpen} /> : null}
    </>
  )
}

export default App
