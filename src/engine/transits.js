import { calculateLahiriAyanamsa, normalizeDegrees } from "./ayanamsa.js";
import { getWholeSignHouse } from "./dignity.js";
import { getTropicalLongitude } from "./ephemeris.js";
import { RASHIS } from "../constants/constants.js";

/**
 * Computes current sidereal transits (Gochar) for Saturn, Jupiter, Rahu, and Ketu
 * relative to the native's natal Moon and Lagna — 100% client-side using astronomy-engine.
 */
export function calculateCurrentTransits(ascSignIndex, moonSignIndex, nodeMode = "mean", referenceDate = new Date()) {
    const ayanamsa = calculateLahiriAyanamsa(referenceDate);
    const transitPlanets = ["Saturn", "Jupiter", "Rahu", "Ketu"];
    const positions = {};

    for (const id of transitPlanets) {
        const trop = getTropicalLongitude(id, referenceDate, nodeMode);
        const sid = normalizeDegrees(trop - ayanamsa);
        const signIndex = Math.floor(sid / 30) % 12;
        const degreeInSign = sid - signIndex * 30;
        positions[id] = {
            id,
            siderealLongitude: sid,
            degreeInSign,
            rashi: RASHIS[signIndex],
            houseFromLagna: getWholeSignHouse(signIndex, ascSignIndex),
            houseFromMoon: getWholeSignHouse(signIndex, moonSignIndex),
        };
    }

    const satFromMoon = positions.Saturn.houseFromMoon;
    let sadeSatiPhase = null;
    if (satFromMoon === 12) sadeSatiPhase = "Rising (1st Phase)";
    else if (satFromMoon === 1) sadeSatiPhase = "Peak (2nd Phase)";
    else if (satFromMoon === 2) sadeSatiPhase = "Setting (3rd Phase)";

    const isDhaiya = satFromMoon === 4 || satFromMoon === 8;
    const dhaiyaLabel =
        satFromMoon === 4 ? "Ardhashtama Shani (4th from Moon)" : satFromMoon === 8 ? "Ashtama Shani (8th from Moon)" : null;

    const jupFromMoon = positions.Jupiter.houseFromMoon;
    const jupiterFavorableFromMoon = [2, 5, 7, 9, 11].includes(jupFromMoon);

    return {
        date: referenceDate,
        positions,
        sadeSati: {
            isActive: Boolean(sadeSatiPhase),
            phase: sadeSatiPhase,
            houseFromMoon: satFromMoon,
        },
        dhaiya: {
            isActive: isDhaiya,
            label: dhaiyaLabel,
        },
        jupiterGochar: {
            houseFromMoon: jupFromMoon,
            houseFromLagna: positions.Jupiter.houseFromLagna,
            isFavorable: jupiterFavorableFromMoon,
        },
    };
}
