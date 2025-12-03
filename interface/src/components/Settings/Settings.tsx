import { Modal, Paper } from '@mui/material'
import React, { useEffect, useState } from 'react'
import { TLEEntry } from '../../../electron/findPasses'
import SerialPortSelect from './SerialPortSelect'
import SatCard from './SatCard'
import AddSatellite from './AddSatellite'

type Props = {
    isSerialConnected: boolean
    isSettingsOpen: boolean
    setIsSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const Settings = ({ isSerialConnected, isSettingsOpen, setIsSettingsOpen }: Props) => {
    const [tleStrings, setTleStrings] = useState<TLEEntry[]>([])

    const loadConfig = () => {
        window.ipcRenderer.invoke('get-config').then((config) => {
            setTleStrings(config.satTLEs)
        })
    }

    useEffect(() => {
        loadConfig()
    }, [])

    return (
        <Modal
            open={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}>
            <Paper style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: 600,
                color: "white",
                backgroundColor: "#242424",
                padding: "30px",
            }}>
                <h2>Settings</h2>
                <SerialPortSelect isSerialConnected={isSerialConnected} />
                <AddSatellite onSatelliteAdded={loadConfig} />
                <table className='w-full mt-4'>
                    <thead>
                        <tr className='p-1.5'>
                            <th className='text-left'>Satellite ID</th>
                            <th className='text-left'>Name</th>
                            <th className='text-left'>Epoch</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tleStrings.length
                            ? tleStrings.map((tle) => <SatCard key={tle.line1} tleEntry={tle} />)
                            : null
                        }
                    </tbody>
                </table>
            </Paper>
        </Modal>
    )
}

export default Settings