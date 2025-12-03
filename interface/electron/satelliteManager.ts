import https from 'https';
import { writeFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readConfigs, broadcastPassesChanged } from './main';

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
  const filePath = join(__dirname, '../config.json');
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

    // Broadcast updated passes (using in-memory data)
    await broadcastPassesChanged();

    return { success: true };
  } catch (error) {
    console.error('Error adding satellite:', error);
    return { success: false, error: 'Failed to fetch TLE from CelesTrak' };
  }
}
