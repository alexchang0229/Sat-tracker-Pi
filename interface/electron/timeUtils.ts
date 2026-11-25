import { DateTime } from 'luxon';
import { readConfigs } from './config';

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
        // Use real time in UTC
        return DateTime.utc();
    }

    // Use simulated time
    if (!startRealTime || !startSimTime) {
        // Initialize simulation on first call
        startRealTime = DateTime.utc();
        startSimTime = DateTime.fromISO(config.time.simulatedStartDate);
    }

    const timeSpeed = config.time.simulatedTimeSpeed || 1.0;
    const elapsedMs = DateTime.utc().diff(startRealTime).milliseconds;
    return startSimTime.plus({ milliseconds: elapsedMs * timeSpeed });
}

/**
 * Returns the time speed multiplier from config.json.
 * - 1.0 = real-time (1 second real = 1 second simulated)
 * - 60.0 = 60x speed (1 second real = 1 minute simulated)
 * - 3600.0 = 3600x speed (1 second real = 1 hour simulated)
 */
export function getTimeSpeed(): number {
    const config = readConfigs();
    if (!config.time || !config.time.useSimulatedTime) {
        return 1.0;
    }
    return config.time.simulatedTimeSpeed || 1.0;
}
