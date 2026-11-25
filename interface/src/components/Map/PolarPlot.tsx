import React, { useEffect, useRef, useState } from 'react';
import { Paper } from '@mui/material';
import { PassInfo } from '../../../electron/findPasses';
import { noradId, TLEEntry } from '../../../electron/tle';
import { DateTime } from 'luxon';
import {
    twoline2satrec,
    degreesToRadians,
    radiansToDegrees,
    gstime,
    propagate,
    eciToEcf,
    ecfToLookAngles,
} from 'satellite.js';

type Props = {
    nextPass: PassInfo | null;
    satelliteTLEs: TLEEntry[];
    stationLat: number;
    stationLon: number;
    stationHeight: number;
    currentTime: DateTime;
};

interface TrajectoryPoint {
    az: number;
    el: number;
    time: Date;
}

const PolarPlot: React.FC<Props> = ({
    nextPass,
    satelliteTLEs,
    stationLat,
    stationLon,
    stationHeight,
    currentTime,
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [trajectory, setTrajectory] = useState<TrajectoryPoint[]>([]);

    // Calculate trajectory when pass changes
    useEffect(() => {
        if (!nextPass) {
            setTrajectory([]);
            return;
        }

        const satTLE = satelliteTLEs.find((tle) => noradId(tle) === nextPass.satId);
        if (!satTLE) {
            setTrajectory([]);
            return;
        }

        const satrec = twoline2satrec(satTLE.line1, satTLE.line2);
        const observer = {
            latitude: degreesToRadians(stationLat),
            longitude: degreesToRadians(stationLon),
            height: stationHeight / 1000,
        };

        const points: TrajectoryPoint[] = [];
        const passStart = nextPass.aos.getTime();
        const passEnd = nextPass.los.getTime();
        const stepMs = 10000; // 10 second steps

        for (let t = passStart; t <= passEnd; t += stepMs) {
            const time = new Date(t);
            const pv = propagate(satrec, time);

            if (pv?.position) {
                const gmst = gstime(time);
                const positionEcf = eciToEcf(pv.position, gmst);
                const lookAngles = ecfToLookAngles(observer, positionEcf);

                const azimuth = radiansToDegrees(lookAngles.azimuth);
                const elevation = radiansToDegrees(lookAngles.elevation);

                if (elevation >= 0) {
                    points.push({ az: azimuth, el: elevation, time });
                }
            }
        }

        setTrajectory(points);
    }, [nextPass, satelliteTLEs, stationLat, stationLon, stationHeight]);

    // Draw polar plot
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const size = 200;
        const centerX = size / 2;
        const centerY = size / 2;
        const maxRadius = size / 2 - 20;

        // Clear canvas
        ctx.clearRect(0, 0, size, size);

        // Draw background
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, size, size);

        // Draw concentric circles (elevation rings)
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 1;
        for (let el = 0; el <= 90; el += 30) {
            const radius = maxRadius * (1 - el / 90);
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
            ctx.stroke();

            // Label elevation
            if (el > 0) {
                ctx.fillStyle = '#888';
                ctx.font = '10px monospace';
                ctx.fillText(`${el}°`, centerX + radius + 3, centerY);
            }
        }

        // Draw azimuth lines (N, E, S, W)
        ctx.strokeStyle = '#444';
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - maxRadius);
        ctx.lineTo(centerX, centerY + maxRadius);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(centerX - maxRadius, centerY);
        ctx.lineTo(centerX + maxRadius, centerY);
        ctx.stroke();

        // Label cardinal directions
        ctx.fillStyle = '#aaa';
        ctx.font = '12px monospace';
        ctx.fillText('N', centerX - 6, centerY - maxRadius - 5);
        ctx.fillText('E', centerX + maxRadius + 5, centerY + 4);
        ctx.fillText('S', centerX - 6, centerY + maxRadius + 15);
        ctx.fillText('W', centerX - maxRadius - 15, centerY + 4);

        if (trajectory.length === 0) return;

        // Draw trajectory path
        ctx.strokeStyle = '#4fc3f7';
        ctx.lineWidth = 2;
        ctx.beginPath();

        trajectory.forEach((point, index) => {
            const radius = maxRadius * (1 - point.el / 90);
            const angleRad = degreesToRadians(point.az - 90); // -90 to start from north
            const x = centerX + radius * Math.cos(angleRad);
            const y = centerY + radius * Math.sin(angleRad);

            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        ctx.stroke();

        // Mark AOS and LOS
        const aosPoint = trajectory[0];
        const losPoint = trajectory[trajectory.length - 1];

        // AOS marker (green)
        const aosRadius = maxRadius * (1 - aosPoint.el / 90);
        const aosAngle = degreesToRadians(aosPoint.az - 90);
        const aosX = centerX + aosRadius * Math.cos(aosAngle);
        const aosY = centerY + aosRadius * Math.sin(aosAngle);
        ctx.fillStyle = '#4caf50';
        ctx.beginPath();
        ctx.arc(aosX, aosY, 4, 0, 2 * Math.PI);
        ctx.fill();

        // LOS marker (red)
        const losRadius = maxRadius * (1 - losPoint.el / 90);
        const losAngle = degreesToRadians(losPoint.az - 90);
        const losX = centerX + losRadius * Math.cos(losAngle);
        const losY = centerY + losRadius * Math.sin(losAngle);
        ctx.fillStyle = '#f44336';
        ctx.beginPath();
        ctx.arc(losX, losY, 4, 0, 2 * Math.PI);
        ctx.fill();

        // Draw current position if pass is active
        const now = currentTime.toJSDate();
        if (now >= nextPass!.aos && now <= nextPass!.los) {
            // Find current position by interpolation
            const currentIdx = trajectory.findIndex((p) => p.time >= now);
            if (currentIdx > 0) {
                const point = trajectory[currentIdx];
                const currentRadius = maxRadius * (1 - point.el / 90);
                const currentAngle = degreesToRadians(point.az - 90);
                const currentX = centerX + currentRadius * Math.cos(currentAngle);
                const currentY = centerY + currentRadius * Math.sin(currentAngle);

                // Current position marker (yellow)
                ctx.fillStyle = '#ffeb3b';
                ctx.beginPath();
                ctx.arc(currentX, currentY, 5, 0, 2 * Math.PI);
                ctx.fill();
                ctx.strokeStyle = '#000';
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }
    }, [trajectory, currentTime, nextPass]);

    if (!nextPass) {
        return null;
    }

    return (
        <div className="absolute bottom-4 left-4 z-10">
            <Paper style={{ backgroundColor: '#242424', padding: '8px' }}>
                <div className="text-white text-sm mb-1 font-medium">{nextPass.satName}</div>
                <canvas ref={canvasRef} width={200} height={200} />
            </Paper>
        </div>
    );
};

export default PolarPlot;
