import https from 'https';
import { writeFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { app } from 'electron';
import { readConfigs, broadcastPassesChanged, broadcastSatellitesChanged } from './main';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// In-memory cache of satellites to avoid triggering hot reload on every add
let satelliteCache: any[] | null = null;

/**
 * Fetches TLE data from CelesTrak for a given satellite ID
 */
async function fetchTLEFromCelesTrak(satelliteId: string): Promise<{ name: string; line1: string; line2: string } | null> {
  return new Promise((resolve, reject) => {
    const url = `https://celestrak.org/NORAD/elements/gp.php?CATNR=${satelliteId}&FORMAT=TLE`;

    https.get(url, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        const lines = data.trim().split('\n');

        if (lines.length >= 3) {
          const name = lines[0].trim();
          const line1 = lines[1].trim();
          const line2 = lines[2].trim();

          // Validate TLE format
          if (line1.startsWith('1 ') && line2.startsWith('2 ')) {
            resolve({ name, line1, line2 });
          } else {
            resolve(null);
          }
        } else {
          resolve(null);
        }
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

/**
 * Saves updated config to config.json
 */
function saveConfigToFile(config: any) {
  // In production, config.json is in extraResources (process.resourcesPath)
  // In development, it's in the interface directory
  const filePath = app.isPackaged
    ? join(process.resourcesPath, 'config.json')
    : join(__dirname, '../config.json');
  writeFileSync(filePath, JSON.stringify(config, null, 4), 'utf-8');
}

/**
 * Gets current satellites from cache or config
 */
export function getSatellites(): any[] {
  if (satelliteCache === null) {
    const config = readConfigs();
    satelliteCache = config.satTLEs || [];
  }
  return satelliteCache!;
}

/**
 * Saves current satellite cache to config.json
 */
export function saveConfig() {
  const config = readConfigs();
  config.satTLEs = satelliteCache || [];
  saveConfigToFile(config);
}

/**
 * Adds a satellite to the in-memory cache by fetching its TLE from CelesTrak
 * @param satelliteId NORAD satellite ID
 * @returns Success/error result object
 */
export async function addSatellite(satelliteId: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Fetch TLE from CelesTrak
    const tleData = await fetchTLEFromCelesTrak(satelliteId);

    if (!tleData) {
      return { success: false, error: 'Satellite not found or invalid TLE data' };
    }

    // Get current satellites
    const satellites = getSatellites();

    // Check if satellite already exists
    const existingIndex = satellites.findIndex(
      (tle: any) => tle.line1 === tleData.line1 || tle.name === tleData.name
    );

    if (existingIndex !== -1) {
      // Update existing satellite
      satellites[existingIndex] = tleData;
    } else {
      // Add new satellite
      satellites.push(tleData);
    }

    // Broadcast updated satellites and passes (using in-memory data)
    broadcastSatellitesChanged();
    await broadcastPassesChanged();

    return { success: true };
  } catch (error) {
    console.error('Error adding satellite:', error);
    return { success: false, error: 'Failed to fetch TLE from CelesTrak' };
  }
}

/**
 * Extracts NORAD satellite ID from TLE line 1
 * @param line1 TLE line 1
 * @returns NORAD satellite ID
 */
function extractSatelliteId(line1: string): string {
  // NORAD ID is in columns 3-7 of line 1
  return line1.substring(2, 7).trim();
}

/**
 * Updates all existing satellites with fresh TLE data from CelesTrak
 * @returns Success/error result object with counts
 */
export async function updateAllTLEs(): Promise<{ success: boolean; updated: number; failed: number; errors: string[] }> {
  const satellites = getSatellites();
  const errors: string[] = [];
  let updated = 0;
  let failed = 0;

  for (let i = 0; i < satellites.length; i++) {
    const satellite = satellites[i];
    const satelliteId = extractSatelliteId(satellite.line1);

    try {
      const tleData = await fetchTLEFromCelesTrak(satelliteId);

      if (tleData) {
        satellites[i] = tleData;
        updated++;
      } else {
        failed++;
        errors.push(`${satellite.name}: TLE not found or invalid`);
      }
    } catch (error) {
      failed++;
      errors.push(`${satellite.name}: Failed to fetch TLE`);
      console.error(`Error updating satellite ${satellite.name}:`, error);
    }
  }

  // Broadcast updated satellites and passes if any satellites were updated
  if (updated > 0) {
    broadcastSatellitesChanged();
    await broadcastPassesChanged();
  }

  return {
    success: updated > 0,
    updated,
    failed,
    errors
  };
}

/**
 * Deletes a satellite from the in-memory cache
 * @param satelliteName Name of the satellite to delete
 * @returns Success/error result object
 */
export async function deleteSatellite(satelliteName: string): Promise<{ success: boolean; error?: string }> {
  try {
    const satellites = getSatellites();
    const index = satellites.findIndex((sat: any) => sat.name === satelliteName);

    if (index === -1) {
      return { success: false, error: 'Satellite not found' };
    }

    // Remove satellite from array
    satellites.splice(index, 1);

    // Broadcast updated satellites and passes
    broadcastSatellitesChanged();
    await broadcastPassesChanged();

    return { success: true };
  } catch (error) {
    console.error('Error deleting satellite:', error);
    return { success: false, error: 'Failed to delete satellite' };
  }
}
