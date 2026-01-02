import React, { useRef, useEffect, useState } from "react";
import Globe, { GlobeMethods } from "react-globe.gl";
import useResizeMap from "./useResizeMap";
import useMapSatellites from "./useMapSatellites";
import TimeDisplay from "./TimeDisplay";
import PolarPlot from "./PolarPlot";
import { PassInfo } from "../../../electron/findPasses";
import { useCurrentTime } from "../../hooks/useCurrentTime";

const WorldMap: React.FC = () => {
    const globeRef = useRef<GlobeMethods | undefined>(undefined);
    const globeContainerRef = useRef<HTMLDivElement | null>(null);
    let montreal = { lat: 45.5017, lng: -73.5673, label: "Montreal" }; // Montreal coords

    const { width, height } = useResizeMap({ globeContainerRef });
    const { pathProps, satLabelProps, satTLEs } = useMapSatellites();
    const currentTime = useCurrentTime();

    const [upcomingPasses, setUpcomingPasses] = useState<PassInfo[]>([]);
    const [config, setConfig] = useState<any>(null);

    // Fetch upcoming passes and config
    useEffect(() => {
        window.ipcRenderer.invoke('upcoming-passes').then((passes) => {
            setUpcomingPasses(passes);
        });

        window.ipcRenderer.invoke('get-config').then((cfg) => {
            setConfig(cfg);
        });

        const handlePassesChanged = (_event: any, passes: PassInfo[]) => {
            setUpcomingPasses(passes);
        };

        window.ipcRenderer.on('passes-changed', handlePassesChanged);

        return () => {
            window.ipcRenderer.off('passes-changed', handlePassesChanged);
        };
    }, []);

    // Get next pass (first in the list or currently active)
    const nextPass = upcomingPasses.length > 0 ? upcomingPasses[0] : null;

    return (
        <div
            ref={globeContainerRef}
            className="ml-auto h-lvh w-lvw"
        >
            <Globe
                ref={globeRef}
                {...pathProps}
                {...satLabelProps}
                labelsData={[montreal]}
                labelsTransitionDuration={0}
                globeImageUrl="./earth-day.jpg"
                backgroundImageUrl="./night-sky.png"
                labelText="label"
                labelSize={1.7}
                labelDotRadius={0.4}
                width={width}
                height={height}
            />
            <TimeDisplay />
            {config && (
                <PolarPlot
                    nextPass={nextPass}
                    satelliteTLEs={satTLEs}
                    stationLat={config.station.lat}
                    stationLon={config.station.lon}
                    stationHeight={config.station.height}
                    currentTime={currentTime}
                />
            )}
        </div>
    );
};

export default WorldMap;
