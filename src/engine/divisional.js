import { RASHIS } from "../constants/constants.js";

/**
 * Computes the D9 (Navamsha) sign index for a given sidereal longitude (0..360).
 * Each Navamsha spans 3° 20' (30/9 degrees).
 */
export function calculateNavamshaSignIndex(siderealLongitude) {
    const normalized = ((siderealLongitude % 360) + 360) % 360;
    const navamshaSpan = 30 / 9;
    return Math.floor(normalized / navamshaSpan) % 12;
}

export function getNavamshaRashi(siderealLongitude) {
    return RASHIS[calculateNavamshaSignIndex(siderealLongitude)];
}
