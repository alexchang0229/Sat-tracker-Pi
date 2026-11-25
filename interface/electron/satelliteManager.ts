import https from 'https';
import { readConfigs } from './config';
import { noradId, TLEEntry } from './tle';

/**
 * Fetches TLE data from CelesTrak for a given satellite ID
 */
async function fetchTLEFromCelesTrak(satelliteId: string): Promise<TLEEntry | null> {
  return new Promise((resolve, reject) => {
    const url = `https://celestrak.org/NORAD/elements/gp.php?CATNR=${encodeURIComponent(satelliteId)}&FORMAT=TLE`;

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
 * Gets the current satellites (the in-memory config's list, mutated in place)
 */
export function getSatellites(): TLEEntry[] {
  return readConfigs().satTLEs;
}

/**
 * Adds a satellite by fetching its TLE from CelesTrak, or updates it if it is already tracked
 * @param satelliteId NORAD satellite ID
 * @returns Success/error result object
 */
export async function addSatellite(satelliteId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const tleData = await fetchTLEFromCelesTrak(satelliteId);

    if (!tleData) {
      return { success: false, error: 'Satellite not found or invalid TLE data' };
    }

    const satellites = getSatellites();
    const existingIndex = satellites.findIndex((tle) => noradId(tle) === noradId(tleData));

    if (existingIndex !== -1) {
      satellites[existingIndex] = tleData;
    } else {
      satellites.push(tleData);
    }

    return { success: true };
  } catch (error) {
    console.error('Error adding satellite:', error);
    return { success: false, error: 'Failed to fetch TLE from CelesTrak' };
  }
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

    try {
      const tleData = await fetchTLEFromCelesTrak(noradId(satellite));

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

  return {
    success: updated > 0,
    updated,
    failed,
    errors
  };
}

/**
 * Removes a satellite
 * @param satelliteId NORAD ID of the satellite to delete
 * @returns Success/error result object
 */
export function deleteSatellite(satelliteId: string): { success: boolean; error?: string } {
  const satellites = getSatellites();
  const index = satellites.findIndex((sat) => noradId(sat) === satelliteId);

  if (index === -1) {
    return { success: false, error: 'Satellite not found' };
  }

  satellites.splice(index, 1);
  return { success: true };
}
