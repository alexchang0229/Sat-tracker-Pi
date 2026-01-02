import React, { useEffect, useMemo, useState, } from "react";
import {
    twoline2satrec,
    gstime,
    propagate,
    eciToGeodetic,
    degreesLat,
    degreesLong
} from "satellite.js";
import { TLEEntry } from "../../../electron/findPasses";
import { useCurrentTime } from "../../hooks/useCurrentTime";


const useMapSatellites = () => {
    const [satTLEs, setSatTLEs] = useState<TLEEntry[]>([]);
    const now = useCurrentTime();

    useEffect(() => {
        // Load initial satellites
        window.ipcRenderer.invoke('get-config').then((config) => {
            setSatTLEs(config.satTLEs);
        })

        // Listen for satellites-changed events from main process
        const handleSatellitesChanged = (_event: any, satellites: TLEEntry[]) => {
            console.log('Received satellites-changed event with', satellites.length, 'satellites');
            setSatTLEs(satellites);
        };

        window.ipcRenderer.on('satellites-changed', handleSatellitesChanged);

        // Cleanup listener on unmount
        return () => {
            window.ipcRenderer.off('satellites-changed', handleSatellitesChanged);
        };
    }, [])
    // Propagate TLEs to get lat/lng/alt arrays
    function computeOrbit(satTLE: TLEEntry, minutes = 20, stepSec = 60) {
        const satrec = twoline2satrec(satTLE.line1, satTLE.line2);
        const points = [];
        for (let t = -minutes * 60; t <= 0; t += stepSec) {
            const time = now.plus({ seconds: t }).toJSDate();
            const eci = propagate(satrec, time);
            if (!eci?.position) continue;
            const gmst = gstime(time);
            const geo = eciToGeodetic(eci.position, gmst);
            const lat = degreesLat(geo.latitude);
            const lon = degreesLong(geo.longitude);
            const alt = geo.height / 6371; // relative to Earth radius for react-globe alt
            points.push([lat, lon, alt, satTLE.name]);
        }
        return points;
    }

    const satPathData = useMemo(() => {
        if (satTLEs.length === 0) return [];
        return satTLEs.map(sat => computeOrbit(sat))
    }, [satTLEs, now]);

    let pathProps = {
        pathsData: satPathData,
        pathPointAlt: (d: any) => d[2],
        pathColor: () => ['rgba(255, 199, 0, 0.1)', 'rgba(255, 199, 0, 1)'],
        pathTransitionDuration: 0,
    }

    let satLabelProps = {
        htmlElementsData: satPathData.map(path => path.at(-1)).filter(p => p !== undefined).map(p => ({ lat: p[0], lng: p[1], alt: p[2], label: p[3] })),
        htmlLat: (d: any) => d.lat,
        htmlLng: (d: any) => d.lng,
        htmlAltitude: (d: any) => d.alt,
        htmlElement: (d: any) => {
            const el = document.createElement('div');
            el.innerHTML = d.label;
            el.style.color = d.color;
            el.style.width = `${d.size}px`;
            el.style.transition = 'opacity 250ms';
            el.style.pointerEvents = 'auto';
            el.style.cursor = 'pointer';
            el.onclick = () => console.info(d);
            return el;
        }
    }
    return { pathProps, satLabelProps, satTLEs }
}

export default useMapSatellites