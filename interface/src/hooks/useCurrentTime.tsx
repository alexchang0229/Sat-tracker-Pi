import { useEffect, useState } from 'react';
import { DateTime } from 'luxon';

/**
 * Hook to get the current time from the backend (simulated or real based on config)
 * Updates every second
 */
export const useCurrentTime = () => {
    const [currentTime, setCurrentTime] = useState<DateTime>(DateTime.utc());

    useEffect(() => {
        const updateTime = async () => {
            try {
                const timeISO = await window.ipcRenderer.invoke('get-current-time');
                const dt = DateTime.fromISO(timeISO, { zone: "UTC" });
                setCurrentTime(dt);
            } catch (error) {
                console.error('Error fetching current time:', error);
                // Fallback to local time if backend fails
                setCurrentTime(DateTime.utc());
            }
        };

        updateTime();
        const interval = setInterval(updateTime, 1000);
        return () => clearInterval(interval);
    }, []);

    return currentTime;
};
