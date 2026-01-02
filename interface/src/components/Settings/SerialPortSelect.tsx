import React, { useState } from 'react'
import { Button } from '@mui/material'
import useGetSerialPorts from './useGetSerialPorts'

type Props = {
    isSerialConnected: boolean
}

const SerialPortSelect = ({ isSerialConnected }: Props) => {
    const serialPorts = useGetSerialPorts()

    const handleConnect = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const form = e.target as HTMLFormElement;
        let port = (form.elements[0] as HTMLInputElement).value
        if (isSerialConnected) {
            window.ipcRenderer.invoke("disconnect-serial", null)
        } else {
            window.ipcRenderer.invoke("connect-serial", port)
        }
    }

    let portOptions = serialPorts.map(port => <option value={port.path} key={port.path}>{port.friendlyName ? port.friendlyName : port.path}</option>)
    if (portOptions.length === 0) {
        portOptions = [<option value="" key="no-ports" disabled>No Ports Found</option>]
    }

    return (
        <div className='mb-4'>
            <form onSubmit={handleConnect} >
                <select
                    className='bg-gray-800 p-2 rounded-lg mr-2'
                    name="serialPort"
                    id="serialPort"
                >
                    {portOptions}
                </select>
                <Button type='submit' variant='contained' color={isSerialConnected ? 'error' : 'primary'}>
                    {isSerialConnected ? 'Disconnect' : 'Connect'}
                </Button>
            </form>
        </div>
    )
}

export default SerialPortSelect