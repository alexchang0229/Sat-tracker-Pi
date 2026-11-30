import { useEffect, useState } from 'react'
import UpcomingPasses from './UpcomingPasses'
import PolarPlot from './Map/PolarPlot'
import { PassInfo } from '../../electron/findPasses'
import { TLEEntry } from '../../electron/tle'
import { useCurrentTime } from '../hooks/useCurrentTime'

const POLAR_PLOT_SIZE = 260

const SidePanel = () => {
    const [passes, setPasses] = useState<PassInfo[]>([])
    const [config, setConfig] = useState<any>(null)
    const [satTLEs, setSatTLEs] = useState<TLEEntry[]>([])
    const currentTime = useCurrentTime()

    useEffect(() => {
        window.ipcRenderer.invoke('upcoming-passes').then(setPasses)
        window.ipcRenderer.invoke('get-config').then((cfg) => {
            setConfig(cfg)
            setSatTLEs(cfg.satTLEs)
        })

        const unsubPasses = window.ipcRenderer.on('passes-changed', (_event: any, p: PassInfo[]) => setPasses(p))
        const unsubSats = window.ipcRenderer.on('satellites-changed', (_event: any, s: TLEEntry[]) => setSatTLEs(s))
        return () => {
            unsubPasses()
            unsubSats()
        }
    }, [])

    const nextPass = passes.length > 0 ? passes[0] : null

    return (
        <aside className='flex flex-col h-full w-[330px] shrink-0 text-white bg-[#1e1e1e] border-r border-white/10 z-10'>
            <section className='flex flex-col flex-1 min-h-0 p-4 pb-2'>
                <h2 className='text-xl font-medium mb-2'>Upcoming Passes</h2>
                <UpcomingPasses passes={passes} />
            </section>
            <section className='p-4 pt-2 border-t border-white/10'>
                <h2 className='text-xl font-medium mb-2'>
                    Pass Profile
                    {nextPass && <span className='text-base text-gray-400 font-normal ml-2'>{nextPass.satName}</span>}
                </h2>
                {config && nextPass ? (
                    <PolarPlot
                        nextPass={nextPass}
                        satelliteTLEs={satTLEs}
                        stationLat={config.station.lat}
                        stationLon={config.station.lon}
                        stationHeight={config.station.height}
                        currentTime={currentTime}
                        size={POLAR_PLOT_SIZE}
                    />
                ) : (
                    <div
                        className='flex items-center justify-center text-base text-gray-500 bg-[#1a1a1a] mx-auto'
                        style={{ width: POLAR_PLOT_SIZE, height: POLAR_PLOT_SIZE }}
                    >
                        No upcoming passes
                    </div>
                )}
            </section>
        </aside>
    )
}

export default SidePanel
