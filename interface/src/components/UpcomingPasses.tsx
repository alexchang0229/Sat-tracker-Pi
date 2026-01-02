import { Paper } from '@mui/material'
import React, { useEffect, useState } from 'react'
import SatPassRow from './SatPassRow'
import { PassInfo } from '../../electron/findPasses'


const UpcomingPasses = () => {
    const [satellitePasses, setSatellitePasses] = useState<PassInfo[]>([])
    const [minElevation, setMinElevation] = useState<number>(5)

    useEffect(() => {
        // Fetch config for min elevation
        window.ipcRenderer.invoke('get-config').then((config) => {
            const minElev = config.station?.minElevation ?? 5;
            setMinElevation(minElev);
        });

        // Initial fetch
        window.ipcRenderer.invoke('upcoming-passes').then((passes) => {
            setSatellitePasses(passes)
        })

        // Listen for passes-changed events from main process
        const handlePassesChanged = (_event: any, passes: any[]) => {
            console.log('Received passes-changed event with', passes.length, 'passes');
            setSatellitePasses(passes);
        };

        window.ipcRenderer.on('passes-changed', handlePassesChanged);

        // Cleanup on unmount
        return () => {
            window.ipcRenderer.off('passes-changed', handlePassesChanged);
        };
    }, [])

    // Filter passes based on minimum elevation
    const filteredPasses = satellitePasses.filter(pass => pass.maxElevation >= minElevation);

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
                        {filteredPasses.length
                            ? filteredPasses.map((satPass, ind) =>
                                <SatPassRow
                                    satPass={satPass}
                                    showCountdown={ind < 3}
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