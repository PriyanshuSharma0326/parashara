import {
    COMBUSTION_ORBS,
    DEBILITATION_DATA,
    EXALTATION_DATA,
    MOOLATRIKONA_DATA,
    NATURAL_FRIENDSHIP,
    OWN_SIGNS,
    RASHIS,
    SPECIAL_ASPECTS,
} from "../constants/constants.js";

export function angularDistance(lonA, lonB) {
    const diff = Math.abs(lonA - lonB) % 360;
    return diff > 180 ? 360 - diff : diff;
}

export function getWholeSignHouse(signIndex, referenceSignIndex) {
    return ((signIndex - referenceSignIndex + 12) % 12) + 1;
}

export function checkCombustion(planet, planetSiderealLon, sunSiderealLon, isRetrograde) {
    if (planet === "Sun" || planet === "Rahu" || planet === "Ketu") {
        return { isCombust: false, orb: null };
    }
    const spec = COMBUSTION_ORBS[planet];
    if (!spec) return { isCombust: false, orb: null };
    const threshold = isRetrograde ? spec.retrograde : spec.direct;
    const dist = angularDistance(planetSiderealLon, sunSiderealLon);
    return { isCombust: dist <= threshold, orb: dist };
}

export function getNaturalRelationship(planet, other) {
    if (planet === other) return "Self";
    const rel = NATURAL_FRIENDSHIP[planet];
    if (rel.friends.includes(other)) return "Friend";
    if (rel.enemies.includes(other)) return "Enemy";
    return "Neutral";
}

/**
 * Tatkalika Maitri (Temporal Friendship) — BPHS Ch. 15:
 * Planets in the 2nd, 3rd, 4th, 10th, 11th, or 12th sign from a planet are temporal friends.
 */
export function getTemporalRelationship(planetSign, otherSign, isSelf) {
    if (isSelf) return "Self";
    const dist = getWholeSignHouse(otherSign, planetSign);
    return [2, 3, 4, 10, 11, 12].includes(dist) ? "Friend" : "Enemy";
}

/**
 * Panchadha Maitri (Five-fold Compound Dignity) combining natural + temporal relationship.
 */
export function calculateDignity(planet, signIndex, longitudeInSign, allPlanetSigns) {
    const dispositor = RASHIS[signIndex].lord;

    if (EXALTATION_DATA[planet].sign === signIndex) {
        return {
            dignity: "Exalted",
            naturalRelationship: getNaturalRelationship(planet, dispositor),
            temporalRelationship: getTemporalRelationship(
                signIndex,
                allPlanetSigns[dispositor],
                planet === dispositor
            ),
        };
    }

    if (DEBILITATION_DATA[planet].sign === signIndex) {
        return {
            dignity: "Debilitated",
            naturalRelationship: getNaturalRelationship(planet, dispositor),
            temporalRelationship: getTemporalRelationship(
                signIndex,
                allPlanetSigns[dispositor],
                planet === dispositor
            ),
        };
    }

    const mt = MOOLATRIKONA_DATA[planet];
    if (mt && mt.sign === signIndex && longitudeInSign >= mt.start && longitudeInSign < mt.end) {
        return {
            dignity: "Moolatrikona",
            naturalRelationship: "Self",
            temporalRelationship: "Self",
        };
    }

    if (OWN_SIGNS[planet].includes(signIndex)) {
        return {
            dignity: "Own Sign",
            naturalRelationship: "Self",
            temporalRelationship: "Self",
        };
    }

    const nat = getNaturalRelationship(planet, dispositor);
    const temp = getTemporalRelationship(signIndex, allPlanetSigns[dispositor], planet === dispositor);

    let dignity = "Neutral";
    if (nat === "Friend" && temp === "Friend") dignity = "Great Friend";
    else if (nat === "Friend" && temp === "Enemy") dignity = "Neutral";
    else if (nat === "Neutral" && temp === "Friend") dignity = "Friend";
    else if (nat === "Neutral" && temp === "Enemy") dignity = "Enemy";
    else if (nat === "Enemy" && temp === "Friend") dignity = "Neutral";
    else if (nat === "Enemy" && temp === "Enemy") dignity = "Great Enemy";

    return { dignity, naturalRelationship: nat, temporalRelationship: temp };
}

export function getAspectedHouses(planet, planetHouse) {
    const offsets = SPECIAL_ASPECTS[planet];
    return offsets
        .map((offset) => ((planetHouse - 1 + offset - 1) % 12) + 1)
        .sort((a, b) => a - b);
}

export function dignityScore(dignity) {
    switch (dignity) {
        case "Exalted":
            return 5;
        case "Moolatrikona":
            return 4;
        case "Own Sign":
            return 3.5;
        case "Great Friend":
            return 2.5;
        case "Friend":
            return 1.5;
        case "Neutral":
            return 0;
        case "Enemy":
            return -1.5;
        case "Great Enemy":
            return -2.5;
        case "Debilitated":
            return -4;
        default:
            return 0;
    }
}

export function isStrongDignity(dignity) {
    return (
        dignity === "Exalted" ||
        dignity === "Moolatrikona" ||
        dignity === "Own Sign" ||
        dignity === "Great Friend"
    );
}
