import { Button, Paper } from '@mui/material'
import React, { useEffect, useState } from 'react'
import SatPassRow from './SatPassRow'

type Props = {}

const UpcomingPasses = (props: Props) => {
    const [satellitePasses, setSatellitePasses] = useState([])

    useEffect(() => {
        window.ipcRenderer.invoke('upcoming-passes').then((passes) => {
            setSatellitePasses(passes)
        })
    }, [])

    return (
        <div className='absolute top-4 left-4 w-72 text-white z-10'>
            <h2 className='text-lg font-medium'>Upcoming Passes</h2>
            <Paper className="overflow-auto max-h-60 p-2" style={{ backgroundColor: "#242424" }}>
                <table className='w-full'>
                    <thead>
                        <tr className='p-1.5'>
                            <th>Satellite</th>
                            <th className="text-center">AOS</th>
                            <th className="text-center">LOS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {satellitePasses.length
                            ? satellitePasses.map((satPass, ind) =>
                                <SatPassRow
                                    satPass={satPass}
                                    key={ind} />
                            )
                            : null
                        }
                    </tbody>
                </table>
            </Paper>
        </div>
    )
}

export default UpcomingPasses