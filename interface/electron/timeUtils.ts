import { DateTime } from 'luxon';
import { readConfigs } from './main';

/**
 * Time speed multiplier for simulated time.
 * - 1.0 = real-time (1 second real = 1 second simulated)
 * - 60.0 = 60x speed (1 second real = 1 minute simulated)
 * - 3600.0 = 3600x speed (1 second real = 1 hour simulated)
 * Only applies when useSimulatedTime is true in config.json
 */
export const SIMULATED_TIME_SPEED = 2.0;

// Time simulation state - initialized on first call
let startRealTime: DateTime | null = null;
let startSimTime: DateTime | null = null;

/**
 * Returns the current time based on config.json settings.
 * If useSimulatedTime is true, returns simulated time starting from simulatedStartDate.
 * If useSimulatedTime is false, returns real time (DateTime.now()).
 */
export function currentTime(): DateTime {
    const config = readConfigs();

    if (!config.time || !config.time.useSimulatedTime) {
        // Use real time
        return DateTime.now();
    }

    // Use simulated time
    if (!startRealTime || !startSimTime) {
        // Initialize simulation on first call
        startRealTime = DateTime.now();
        startSimTime = DateTime.fromISO(config.time.simulatedStartDate, { zone: 'utc' });
    }

    const elapsedMs = DateTime.now().diff(startRealTime).milliseconds;
    return startSimTime.plus({ milliseconds: elapsedMs * SIMULATED_TIME_SPEED });
}
