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

        // Unsubscribe on unmount
        return window.ipcRenderer.on('satellites-changed', handleSatellitesChanged);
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

    // Calculate satellite velocity for speed display
    function calculateSpeed(satTLE: TLEEntry): number {
        const satrec = twoline2satrec(satTLE.line1, satTLE.line2);
        const time = now.toJSDate();
        const eci = propagate(satrec, time);
        if (!eci?.velocity) return 0;
        const vx = eci.velocity.x;
        const vy = eci.velocity.y;
        const vz = eci.velocity.z;
        return Math.sqrt(vx * vx + vy * vy + vz * vz); // km/s
    }

    let satLabelProps = {
        htmlElementsData: satPathData.map((path, idx) => {
            const p = path[path.length - 1];
            if (!p) return undefined;
            const speed = calculateSpeed(satTLEs[idx]);
            return { lat: p[0], lng: p[1], alt: p[2], label: p[3], speed };
        }).filter(p => p !== undefined),
        htmlLat: (d: any) => d.lat,
        htmlLng: (d: any) => d.lng,
        htmlAltitude: (d: any) => d.alt,
        htmlElement: (d: any) => {
            const el = document.createElement('div');
            el.textContent = d.label;
            el.style.color = d.color;
            el.style.width = `${d.size}px`;
            el.style.transition = 'opacity 250ms';
            el.style.pointerEvents = 'auto';
            el.style.cursor = 'pointer';
            el.onclick = () => {
                // Find the satellite TLE for this label
                const satTLE = satTLEs.find(sat => sat.name === d.label);
                if (!satTLE) return;
                // Close any existing bubble and clear its interval
                const existingBubble = document.getElementById('sat-info-bubble');
                if (existingBubble) {
                    const existingInterval = (existingBubble as any).__updateInterval;
                    if (existingInterval) clearInterval(existingInterval);
                    existingBubble.remove();
                }

                // Create info bubble
                const bubble = document.createElement('div');
                bubble.id = 'sat-info-bubble';
                bubble.style.position = 'fixed';
                bubble.style.top = '50%';
                bubble.style.right = '20px';
                bubble.style.transform = 'translateY(-50%)';
                bubble.style.backgroundColor = '#242424';
                bubble.style.border = '2px solid #646cff';
                bubble.style.borderRadius = '8px';
                bubble.style.padding = '20px';
                bubble.style.paddingTop = '30px';
                bubble.style.color = 'white';
                bubble.style.zIndex = '10000';
                bubble.style.minWidth = '300px';
                bubble.style.maxWidth = '350px';
                bubble.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.3)';

                // Create content container with IDs for live updates
                bubble.innerHTML = `
                    <button id="close-bubble" style="position: absolute; top: 8px; right: 8px; background: transparent; border: none; color: #646cff; font-size: 24px; line-height: 1; cursor: pointer; padding: 0; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">&times;</button>
                    <div id="bubble-title" style="font-size: 18px; font-weight: bold; margin-bottom: 10px;"></div>
                    <div style="margin-bottom: 5px;"><strong>Latitude:</strong> <span id="live-lat">--</span>°</div>
                    <div style="margin-bottom: 5px;"><strong>Longitude:</strong> <span id="live-lng">--</span>°</div>
                    <div style="margin-bottom: 5px;"><strong>Altitude:</strong> <span id="live-alt">--</span> km</div>
                    <div style="margin-bottom: 5px;"><strong>Speed:</strong> <span id="live-speed-kmh">--</span> km/h (<span id="live-speed-kms">--</span> km/s)</div>
                `;

                document.body.appendChild(bubble);
                const titleEl = document.getElementById('bubble-title');
                if (titleEl) titleEl.textContent = d.label;

                // Function to update satellite data
                const updateSatelliteData = async () => {
                    const timeStr = await window.ipcRenderer.invoke('get-current-time');
                    const currentTime = new Date(timeStr);

                    const satrec = twoline2satrec(satTLE.line1, satTLE.line2);
                    const eci = propagate(satrec, currentTime);

                    if (eci?.position && eci?.velocity) {
                        const gmst = gstime(currentTime);
                        const geo = eciToGeodetic(eci.position, gmst);
                        const lat = degreesLat(geo.latitude);
                        const lng = degreesLong(geo.longitude);
                        const altKm = geo.height;

                        const vx = eci.velocity.x;
                        const vy = eci.velocity.y;
                        const vz = eci.velocity.z;
                        const speedKms = Math.sqrt(vx * vx + vy * vy + vz * vz);
                        const speedKmh = speedKms * 3600;

                        // Update DOM elements
                        const latEl = document.getElementById('live-lat');
                        const lngEl = document.getElementById('live-lng');
                        const altEl = document.getElementById('live-alt');
                        const speedKmhEl = document.getElementById('live-speed-kmh');
                        const speedKmsEl = document.getElementById('live-speed-kms');

                        if (latEl) latEl.textContent = lat.toFixed(4);
                        if (lngEl) lngEl.textContent = lng.toFixed(4);
                        if (altEl) altEl.textContent = altKm.toFixed(2);
                        if (speedKmhEl) speedKmhEl.textContent = speedKmh.toFixed(2);
                        if (speedKmsEl) speedKmsEl.textContent = speedKms.toFixed(2);
                    }
                };

                // Initial update
                updateSatelliteData();

                // Update every second
                const updateInterval = setInterval(updateSatelliteData, 1000);

                // Store interval on bubble for cleanup
                (bubble as any).__updateInterval = updateInterval;

                // Close button handler
                const closeBtn = document.getElementById('close-bubble');
                if (closeBtn) {
                    closeBtn.onclick = (e) => {
                        e.stopPropagation();
                        clearInterval(updateInterval);
                        bubble.remove();
                        document.removeEventListener('click', outsideClickHandler);
                    };
                }

                // Click outside handler
                const outsideClickHandler = (e: MouseEvent) => {
                    if (!bubble.contains(e.target as Node) && !el.contains(e.target as Node)) {
                        clearInterval(updateInterval);
                        bubble.remove();
                        document.removeEventListener('click', outsideClickHandler);
                    }
                };

                // Add listener after a short delay to prevent immediate closure from the current click
                setTimeout(() => {
                    document.addEventListener('click', outsideClickHandler);
                }, 0);
            };
            return el;
        }
    }
    return { pathProps, satLabelProps, satTLEs }
}

export default useMapSatellites