import {
    MEAN_SOLAR_YEAR_DAYS,
    NAKSHATRAS,
    NAKSHATRA_SPAN_DEG,
    VIMSHOTTARI_ORDER,
    VIMSHOTTARI_TOTAL_YEARS,
} from "../constants/constants.js";
import { normalizeDegrees } from "./ayanamsa.js";

const MS_PER_YEAR = MEAN_SOLAR_YEAR_DAYS * 86400 * 1000;

function addYears(date, years) {
    return new Date(date.getTime() + years * MS_PER_YEAR);
}

function getOrderIndex(lord) {
    return VIMSHOTTARI_ORDER.findIndex((item) => item.lord === lord);
}

/**
 * Computes exact Vimshottari Mahadasha and Antardasha timeline from Moon's sidereal longitude
 * and UTC birth date, highlighting the active period against referenceDate.
 */
export function calculateVimshottariDasha(
    moonSiderealLongitude,
    birthUtcDate,
    referenceDate = new Date()
) {
    const moonLon = normalizeDegrees(moonSiderealLongitude);
    const nakshatraIndex = Math.floor(moonLon / NAKSHATRA_SPAN_DEG) % 27;
    const birthNakshatra = NAKSHATRAS[nakshatraIndex];
    const degreeInNakshatra = moonLon - nakshatraIndex * NAKSHATRA_SPAN_DEG;
    const elapsedFraction = degreeInNakshatra / NAKSHATRA_SPAN_DEG;
    const remainingFraction = 1 - elapsedFraction;

    const startIdx = getOrderIndex(birthNakshatra.lord);
    const firstEntry = VIMSHOTTARI_ORDER[startIdx];
    const balanceYearsAtBirth = firstEntry.years * remainingFraction;

    const virtualBirthMahaStart = addYears(birthUtcDate, -firstEntry.years * elapsedFraction);

    const mahadashas = [];
    let cursor = new Date(birthUtcDate.getTime());
    const refMs = referenceDate.getTime();

    let currentMahadasha = null;
    let currentAntardasha = null;

    for (let i = 0; i < 9; i++) {
        const entry = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
        const isBirthDasha = i === 0;
        const durationYears = isBirthDasha ? balanceYearsAtBirth : entry.years;
        const mahaStart = new Date(cursor.getTime());
        const mahaEnd = addYears(mahaStart, durationYears);

        const fullMahaStart = isBirthDasha ? virtualBirthMahaStart : mahaStart;
        const antardashas = [];
        let adCursor = new Date(fullMahaStart.getTime());
        const lordStartIdx = getOrderIndex(entry.lord);

        for (let j = 0; j < 9; j++) {
            const adEntry = VIMSHOTTARI_ORDER[(lordStartIdx + j) % 9];
            const adDurationYears = (entry.years * adEntry.years) / VIMSHOTTARI_TOTAL_YEARS;
            const adStart = new Date(adCursor.getTime());
            const adEnd = addYears(adStart, adDurationYears);

            if (adEnd.getTime() > mahaStart.getTime()) {
                const clampedStart =
                    adStart.getTime() < mahaStart.getTime() ? new Date(mahaStart.getTime()) : adStart;
                const clampedYears = (adEnd.getTime() - clampedStart.getTime()) / MS_PER_YEAR;
                const isActiveAd = refMs >= clampedStart.getTime() && refMs < adEnd.getTime();

                const antardasha = {
                    lord: adEntry.lord,
                    mahadashaLord: entry.lord,
                    startDate: clampedStart,
                    endDate: adEnd,
                    durationYears: clampedYears,
                    isActive: isActiveAd,
                };
                antardashas.push(antardasha);
                if (isActiveAd) {
                    currentAntardasha = antardasha;
                }
            }

            adCursor = adEnd;
        }

        const isActiveMaha = refMs >= mahaStart.getTime() && refMs < mahaEnd.getTime();
        const mahadasha = {
            lord: entry.lord,
            startDate: mahaStart,
            endDate: mahaEnd,
            durationYears,
            isBirthDasha,
            isActive: isActiveMaha,
            antardashas,
        };

        mahadashas.push(mahadasha);
        if (isActiveMaha) {
            currentMahadasha = mahadasha;
        }

        cursor = mahaEnd;
    }

    return {
        birthNakshatra,
        birthMoonDegreeInNakshatra: degreeInNakshatra,
        balanceYearsAtBirth,
        startingLord: birthNakshatra.lord,
        mahadashas,
        currentMahadasha,
        currentAntardasha,
    };
}
