import { MakeTime, e_tilt } from "astronomy-engine";

/**
 * Lahiri (Chitrapaksha) Ayanamsa using IAU 2006 / Capitaine et al. (2003) precession
 * anchored to SE_SIDM_LAHIRI + nutation in longitude (dpsi) so true-equinox-of-date
 * positions from astronomy-engine cleanly cancel nutation.
 */

export const J2000_JD = 2451545.0;
export const LAHIRI_MEAN_AT_J2000_DEG = 23 + 51 / 60 + 25.5324 / 3600;

export function dateToJulianDayUT(date) {
    return date.getTime() / 86400000 + 2440587.5;
}

export function normalizeDegrees(deg) {
    const mod = deg % 360;
    return mod < 0 ? mod + 360 : mod;
}

export function formatDms(deg) {
    const clean = normalizeDegrees(deg);
    let totalSeconds = Math.round(clean * 3600);
    if (totalSeconds >= 360 * 3600) totalSeconds = 0;

    const degrees = Math.floor(totalSeconds / 3600);
    const rem = totalSeconds % 3600;
    const minutes = Math.floor(rem / 60);
    const seconds = rem % 60;

    return {
        degrees,
        minutes,
        seconds,
        formatted: `${String(degrees).padStart(2, "0")}° ${String(minutes).padStart(2, "0")}' ${String(seconds).padStart(2, "0")}"`,
        shortFormatted: `${degrees}°${String(minutes).padStart(2, "0")}'`,
    };
}

export function calculateMeanLahiriAyanamsa(jdUT) {
    const T = (jdUT - J2000_JD) / 36525.0;
    const precessionArcsec =
        5028.796195 * T +
        1.1054348 * T * T +
        0.00007964 * T * T * T;
    return LAHIRI_MEAN_AT_J2000_DEG + precessionArcsec / 3600.0;
}

export function calculateLahiriAyanamsa(utcDate) {
    const jdUT = dateToJulianDayUT(utcDate);
    const meanAyanamsa = calculateMeanLahiriAyanamsa(jdUT);
    const tilt = e_tilt(MakeTime(utcDate));
    return meanAyanamsa + tilt.dpsi / 3600.0;
}
