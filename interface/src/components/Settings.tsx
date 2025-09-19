import { Modal, Paper, TextField } from '@mui/material'
import React, { useState } from 'react'

type Props = {
    isSettingsOpen: boolean
    setIsSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>
}

const Settings = ({ isSettingsOpen, setIsSettingsOpen }: Props) => {
    const [tleString, setTleString] = useState(`RADARSAT-2
1 32382U 07061A   25059.47498965  .00000247  00000+0  11268-3 0  9998
2 32382  98.5812  68.1573 0001198  89.6826 270.4494 14.29984617898366`)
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

                <TextField slotProps={{ htmlInput: { fontSize: 12, lineHeight: 1.5 } }} size="small" label="TLE string" multiline value={tleString} fullWidth />
            </Paper>
        </Modal>
    )
}

export default Settings