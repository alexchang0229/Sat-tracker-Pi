import React, { useRef, } from "react";
import Globe, { GlobeMethods } from "react-globe.gl";
import useResizeMap from "./useResizeMap";


const WorldMap: React.FC = () => {
    const globeRef = useRef<GlobeMethods | undefined>(undefined);
    const globeContainerRef = useRef<HTMLDivElement | null>(null);

    let montreal = { lat: 45.5017, lng: -73.5673, label: "Montreal" }; // Montreal coords

    const { width, height } = useResizeMap({ globeContainerRef });

    return (
        <div
            ref={globeContainerRef}
            className="ml-auto h-lvh w-lvw"
        >
            <Globe
                ref={globeRef}
                labelsData={[montreal]}
                globeImageUrl="./earth-day.jpg"
                backgroundImageUrl="./night-sky.png"
                labelText="label"
                labelSize={1.7}
                labelDotRadius={0.4}
                width={width}
                height={height}
            />
        </div>
    );
};

export default WorldMap;
