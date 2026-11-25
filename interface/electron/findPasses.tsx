import {
    twoline2satrec,
    degreesToRadians,
    radiansToDegrees,
    gstime,
    propagate,
    eciToEcf,
    ecfToLookAngles,
    SatRec,
} from "satellite.js";
import { readConfigs } from "./config";
import { currentTime } from "./timeUtils";
import { noradId, TLEEntry } from "./tle";

export type { TLEEntry };

export async function upcomingPasses(tleData: TLEEntry[]) {
    const now = currentTime().toJSDate();
    const config = readConfigs();
    const station = config.station;
    const allPasses: PassInfo[] = [];
    const maxSearchMs = 24 * 60 * 60 * 1000; // 24 hours

    for (const sat of tleData) {
        const passes: PassInfo[] = await findPasses(
            sat,
            station.lat,
            station.lon,
            station.height,
            now,
            maxSearchMs
        );

        if (passes.length === 0) {
            console.log(`No passes for ${sat.name} in next 24 hours.`);
            continue;
        }

        allPasses.push(...passes);
    }
    return allPasses.sort((a, b) => a.aos.getTime() - b.aos.getTime());
}

export interface PassInfo {
    satId: string;         // NORAD catalog number
    satName: string;       // Satellite name
    aos: Date;             // Acquisition of Signal (rise)
    maxElevTime: Date;     // Time of maximum elevation (coarse ~1 min)
    maxElevation: number;  // Maximum elevation (degrees)
    los: Date;             // Loss of Signal (set)
    duration: number;      // Duration of the pass (seconds)
}

export async function findPasses(
    sat: TLEEntry,
    latDeg: number,
    lonDeg: number,
    heightM: number,
    startDate: Date,
    maxSearchMs: number,
): Promise<PassInfo[]> {
    const satrec: SatRec = twoline2satrec(sat.line1, sat.line2);
    const config = readConfigs();
    const observer = {
        latitude: degreesToRadians(latDeg),
        longitude: degreesToRadians(lonDeg),
        height: heightM / 1000, // km
    };

    const coarseStepMs = 60_000; // 1 minute coarse step
    const endSearch = startDate.getTime() + maxSearchMs;

    let t = new Date(startDate);
    let prevElev = -90;
    let aosApprox: Date | null = null;
    let maxElev = -90;
    let maxElevTime: Date | null = null;

    const passes: PassInfo[] = [];

    function elevationAt(time: Date): number {
        const pv = propagate(satrec, time);
        if (!pv?.position) return -90;
        const gmst = gstime(time);
        const positionEcf = eciToEcf(pv.position, gmst);
        const look = ecfToLookAngles(observer, positionEcf);
        return radiansToDegrees(look.elevation);
    }

    function refineTime(t1: Date, t2: Date, targetAbove: boolean): Date {
        let start = t1.getTime();
        let end = t2.getTime();
        while (end - start > 1000) { // refine to ~1 second
            const mid = new Date((start + end) / 2);
            const elev = elevationAt(mid);
            if ((elev > 0) === targetAbove) {
                end = mid.getTime();
            } else {
                start = mid.getTime();
            }
        }
        return new Date((start + end) / 2);
    }

    // --- Scan through next 24 hours ---
    while (t.getTime() <= endSearch) {
        const elev = elevationAt(t);

        // detect rise
        if (prevElev <= 0 && elev > 0 && !aosApprox) {
            aosApprox = new Date(t);
            maxElev = elev;
            maxElevTime = new Date(t);
        }

        // track maximum elevation
        if (aosApprox && elev > maxElev) {
            maxElev = elev;
            maxElevTime = new Date(t);
        }

        // detect set
        if (aosApprox && prevElev > 0 && elev <= 0) {
            const losApprox = new Date(t);

            // refine AOS and LOS to 1 sec; each crossing lies in the coarse step before its first sample
            const aos = refineTime(new Date(aosApprox.getTime() - coarseStepMs), aosApprox, true);
            const los = refineTime(new Date(losApprox.getTime() - coarseStepMs), losApprox, false);
            const duration = (los.getTime() - aos.getTime()) / 1000;
            if (maxElev > config.station.minElevation) {
                passes.push({
                    satId: noradId(sat),
                    satName: sat.name,
                    aos,
                    maxElevTime: maxElevTime!,
                    maxElevation: maxElev,
                    los,
                    duration,
                });
            }

            // reset for next pass
            aosApprox = null;
            maxElev = -90;
            maxElevTime = null;
        }

        prevElev = elev;
        t = new Date(t.getTime() + coarseStepMs);
    }

    return passes;
}
