import { useEffect, useState } from 'react'
import { PassInfo } from '../../electron/findPasses';
import { DateTime, Duration } from 'luxon';

type Props = {
    satPass: PassInfo
    showCountdown?: boolean
}


function formatDuration(duration: Duration, pattern: string): string {
    if (duration.valueOf() < 0) {
        return duration.negate().toFormat(pattern)
    } else {
        return "-" + duration.toFormat(pattern)
    }
}

const SatPassRow = ({ satPass, showCountdown = false }: Props) => {
    const [aosCountdown, setAosCountdown] = useState<string>('');
    const [losCountdown, setLosCountdown] = useState<string>('');
    const [isActive, setIsActive] = useState<boolean>(false);

    useEffect(() => {
        if (!showCountdown) return;

        const updateCountdowns = async (): Promise<void> => {
            const timeStr = await window.ipcRenderer.invoke('get-current-time');
            const now = DateTime.fromISO(timeStr);


            const aosTime = DateTime.fromJSDate(new Date(satPass.aos), { zone: 'utc' });
            const losTime = DateTime.fromJSDate(new Date(satPass.los), { zone: 'utc' });

            // Check if pass is currently active
            const active = now >= aosTime && now <= losTime;
            setIsActive(active);

            // Calculate AOS countdown
            const aosDiff = aosTime.diff(now);
            setAosCountdown(formatDuration(aosDiff, "hh:mm:ss"));

            // Calculate LOS countdown
            const losDiff = losTime.diff(now);
            setLosCountdown(formatDuration(losDiff, "hh:mm:ss"));
        };

        updateCountdowns();
        const interval = setInterval(updateCountdowns, 1000);

        return () => clearInterval(interval);
    }, [satPass, showCountdown]);

    const aosTime = DateTime.fromJSDate(new Date(satPass.aos), { zone: 'utc' });
    const losTime = DateTime.fromJSDate(new Date(satPass.los), { zone: 'utc' });

    const aosStr = aosTime.toFormat('HH:mm:ss');
    const losStr = losTime.toFormat('HH:mm:ss');

    return (
        <tr className={isActive ? 'animate-pulse-slow' : ''}>
            <td>{satPass.satName}</td>
            <td className="text-center">
                <div>{aosStr}</div>
                {showCountdown && <div className="text-xs text-gray-400">{aosCountdown}</div>}
            </td>
            <td className="text-center">
                <div>{losStr}</div>
                {showCountdown && <div className="text-xs text-gray-400">{losCountdown}</div>}
            </td>
        </tr>
    )
}

export default SatPassRow