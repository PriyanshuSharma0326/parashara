import { PLANET_ORDER, RASHIS } from "../constants/constants.js";

/**
 * Determines classical functional role of each house lord relative to Lagna
 * based on Brihat Parashara Hora Shastra Ch. 34 (Yogakarakas, Trikona, Dusthana, Maraka).
 */
export function getFunctionalRole(planet, ownedHouses) {
    const hasTrikona = ownedHouses.some((h) => [5, 9].includes(h));
    const hasLagna = ownedHouses.includes(1);
    const hasDusthana = ownedHouses.some((h) => [6, 8, 12].includes(h));
    const isMaraka = ownedHouses.some((h) => h === 2 || h === 7);
    const nonLagnaKendra = ownedHouses.some((h) => [4, 7, 10].includes(h));
    const hasKendra = ownedHouses.some((h) => [1, 4, 7, 10].includes(h));

    if (nonLagnaKendra && hasTrikona) {
        return "Yogakaraka";
    }
    if (hasLagna || (hasTrikona && !hasDusthana)) {
        return "Benefic";
    }
    if (ownedHouses.every((h) => [2, 7].includes(h)) || (isMaraka && ownedHouses.includes(3))) {
        return "Maraka";
    }
    if (hasDusthana && !hasTrikona) {
        return "Malefic";
    }
    if (hasKendra && !hasDusthana && ["Sun", "Moon", "Mars", "Saturn"].includes(planet)) {
        return "Neutral";
    }
    if (isMaraka) {
        return "Maraka";
    }
    return "Neutral";
}

export function analyzeHouseLords(chart) {
    const lagnaIndex = chart.ascendant.rashi.index;

    const ownedByPlanet = {};
    for (let h = 1; h <= 12; h++) {
        const signIndex = (lagnaIndex + h - 1) % 12;
        const lord = RASHIS[signIndex].lord;
        if (!ownedByPlanet[lord]) ownedByPlanet[lord] = [];
        ownedByPlanet[lord].push(h);
    }

    const results = [];
    for (let h = 1; h <= 12; h++) {
        const signIndex = (lagnaIndex + h - 1) % 12;
        const sign = RASHIS[signIndex];
        const lord = sign.lord;
        const lordPos = chart.planets[lord];

        const occupants = PLANET_ORDER.filter((pid) => chart.planets[pid].house === h);
        const aspectedBy = PLANET_ORDER.filter((pid) => chart.planets[pid].aspectsHouses.includes(h));

        results.push({
            house: h,
            sign,
            lord,
            placedInHouse: lordPos.house,
            placedInSign: lordPos.rashi,
            dignity: lordPos.dignity,
            occupants,
            aspectedBy,
            functionalRole: getFunctionalRole(lord, ownedByPlanet[lord]),
        });
    }

    return results;
}

export function getHousesOwnedBy(planet, houseLords) {
    if (planet === "Rahu" || planet === "Ketu") return [];
    return houseLords.filter((hl) => hl.lord === planet).map((hl) => hl.house);
}
