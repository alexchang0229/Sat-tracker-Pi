// Dependency-free so the renderer can import it too.

export interface TLEEntry {
    name: string;
    line1: string;
    line2: string;
}

/** NORAD catalog number, columns 3-7 of TLE line 1. */
export function noradId(tle: TLEEntry): string {
    return tle.line1.substring(2, 7).trim();
}
