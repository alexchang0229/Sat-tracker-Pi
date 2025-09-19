import { Button } from '@mui/material'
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
        <>
            <div className="flex justify-between">
                <h2>Upcoming Passes</h2>
            </div>
            <div className="overflow-auto">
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
            </div>
        </>
    )
}

export default UpcomingPasses