import {
    Body,
    Ecliptic,
    EclipticGeoMoon,
    GeoVector,
    MakeTime,
    SiderealTime,
    SunPosition,
    e_tilt,
} from "astronomy-engine";
import { J2000_JD, dateToJulianDayUT, normalizeDegrees } from "./ayanamsa.js";

export function getTropicalLongitude(body, utcDate, nodeMode = "mean") {
    switch (body) {
        case "Sun":
            return normalizeDegrees(SunPosition(utcDate).elon);
        case "Moon":
            return normalizeDegrees(EclipticGeoMoon(utcDate).lon);
        case "Mars":
            return normalizeDegrees(Ecliptic(GeoVector(Body.Mars, utcDate, true)).elon);
        case "Mercury":
            return normalizeDegrees(Ecliptic(GeoVector(Body.Mercury, utcDate, true)).elon);
        case "Jupiter":
            return normalizeDegrees(Ecliptic(GeoVector(Body.Jupiter, utcDate, true)).elon);
        case "Venus":
            return normalizeDegrees(Ecliptic(GeoVector(Body.Venus, utcDate, true)).elon);
        case "Saturn":
            return normalizeDegrees(Ecliptic(GeoVector(Body.Saturn, utcDate, true)).elon);
        case "Rahu":
            return nodeMode === "true"
                ? calculateTrueLunarNode(utcDate)
                : calculateMeanLunarNode(utcDate);
        case "Ketu":
            return normalizeDegrees(
                (nodeMode === "true"
                    ? calculateTrueLunarNode(utcDate)
                    : calculateMeanLunarNode(utcDate)) + 180
            );
        default:
            throw new Error(`Unknown celestial body: ${body}`);
    }
}

/**
 * Meeus Astronomical Algorithms (Ch. 47, Eq. 47.7): Mean Ascending Lunar Node (Rahu).
 */
export function calculateMeanLunarNode(utcDate) {
    const jd = dateToJulianDayUT(utcDate);
    const T = (jd - J2000_JD) / 36525.0;
    const omega =
        125.0445479 -
        1934.1362891 * T +
        0.0020754 * T * T +
        (T * T * T) / 467441.0 -
        (T * T * T * T) / 60616000.0;
    return normalizeDegrees(omega);
}

/**
 * Meeus Astronomical Algorithms (Ch. 47): True Ascending Lunar Node (Rahu)
 * with major periodic perturbation terms (D, M, M', F).
 */
export function calculateTrueLunarNode(utcDate) {
    const jd = dateToJulianDayUT(utcDate);
    const T = (jd - J2000_JD) / 36525.0;
    const deg2rad = Math.PI / 180;

    const meanNode = calculateMeanLunarNode(utcDate);
    const D = normalizeDegrees(
        297.8501921 + 445267.1114034 * T - 0.0018819 * T * T + (T * T * T) / 545868.0
    ) * deg2rad;
    const M = normalizeDegrees(
        357.5291092 + 35999.0502909 * T - 0.0001536 * T * T + (T * T * T) / 24490000.0
    ) * deg2rad;
    const Mp = normalizeDegrees(
        134.9633964 + 477198.8675055 * T + 0.0087414 * T * T + (T * T * T) / 69699.0
    ) * deg2rad;
    const F = normalizeDegrees(
        93.2720950 + 483202.0175233 * T - 0.0036539 * T * T - (T * T * T) / 3526000.0
    ) * deg2rad;

    const correction =
        -1.4979 * Math.sin(2 * (D - F)) -
        0.1500 * Math.sin(M) -
        0.1226 * Math.sin(2 * D) +
        0.1176 * Math.sin(2 * F) -
        0.0801 * Math.sin(2 * (Mp - F));

    return normalizeDegrees(meanNode + correction);
}

/**
 * Daily apparent ecliptic speed (deg/day) via symmetric finite difference (±6h).
 */
export function getDailySpeed(body, utcDate, nodeMode = "mean") {
    const deltaHours = 6;
    const deltaMs = deltaHours * 3600 * 1000;
    const lPrev = getTropicalLongitude(body, new Date(utcDate.getTime() - deltaMs), nodeMode);
    const lNext = getTropicalLongitude(body, new Date(utcDate.getTime() + deltaMs), nodeMode);

    let diff = lNext - lPrev;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    return diff * (24 / (2 * deltaHours));
}

/**
 * Exact spherical trigonometry calculation of the Tropical Ascendant (Lagna)
 * using Greenwich Apparent Sidereal Time (GAST), observer latitude/longitude,
 * and true obliquity of the ecliptic.
 */
export function calculateTropicalAscendant(utcDate, latitudeDeg, longitudeEastDeg) {
    const gastHours = SiderealTime(utcDate);
    const lstDegrees = normalizeDegrees(gastHours * 15 + longitudeEastDeg);

    const tilt = e_tilt(MakeTime(utcDate));
    const trueObliquityDeg = tilt.tobl;

    const deg2rad = Math.PI / 180;
    const rad2deg = 180 / Math.PI;

    const ramcRad = lstDegrees * deg2rad;
    const epsRad = trueObliquityDeg * deg2rad;
    const latRad = latitudeDeg * deg2rad;

    const y = Math.cos(ramcRad);
    const x = -(Math.sin(epsRad) * Math.tan(latRad) + Math.cos(epsRad) * Math.sin(ramcRad));

    const tropicalAscendant = normalizeDegrees(Math.atan2(y, x) * rad2deg);
    return { tropicalAscendant, lstDegrees, trueObliquityDeg };
}
