import React, { useRef } from "react";
import Globe, { GlobeMethods } from "react-globe.gl";
import useResizeMap from "./useResizeMap";
import useMapSatellites from "./useMapSatellites";
import TimeDisplay from "./TimeDisplay";

const WorldMap: React.FC = () => {
    const globeRef = useRef<GlobeMethods | undefined>(undefined);
    const globeContainerRef = useRef<HTMLDivElement | null>(null);
    let montreal = { lat: 45.5017, lng: -73.5673, label: "Montreal" }; // Montreal coords

    const { width, height } = useResizeMap({ globeContainerRef });

    const { pathProps, satLabelProps } = useMapSatellites()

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
        </div>
    );
};

export default WorldMap;
