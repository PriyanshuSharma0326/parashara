import {
    NAKSHATRAS,
    NAKSHATRA_SPAN_DEG,
    PADA_SPAN_DEG,
    PLANET_META,
    PLANET_ORDER,
    RASHIS,
} from "../constants/constants.js";
import {
    calculateLahiriAyanamsa,
    dateToJulianDayUT,
    formatDms,
    normalizeDegrees,
} from "./ayanamsa.js";
import { calculateVimshottariDasha } from "./dasha.js";
import {
    calculateDignity,
    checkCombustion,
    getAspectedHouses,
    getWholeSignHouse,
} from "./dignity.js";
import { getNavamshaRashi } from "./divisional.js";
import {
    calculateTropicalAscendant,
    getDailySpeed,
    getTropicalLongitude,
} from "./ephemeris.js";
import { localDateTimeToUtc } from "./timezone.js";
import { calculateCurrentTransits } from "./transits.js";

function getNakshatraAndPada(siderealLongitude) {
    const lon = normalizeDegrees(siderealLongitude);
    const nakIndex = Math.floor(lon / NAKSHATRA_SPAN_DEG) % 27;
    const degInNak = lon - nakIndex * NAKSHATRA_SPAN_DEG;
    const pada = Math.floor(degInNak / PADA_SPAN_DEG) + 1;
    const progress = degInNak / NAKSHATRA_SPAN_DEG;
    return {
        nakshatra: NAKSHATRAS[nakIndex],
        pada: Math.min(4, Math.max(1, pada)),
        progress,
    };
}

export function calculateCoreChart(input, referenceDate = new Date()) {
    const nodeMode = input.nodeMode ?? "mean";
    const { utcDate, offsetMinutes, offsetFormatted } = localDateTimeToUtc(
        input.date,
        input.time,
        input.timezone
    );

    const julianDayUT = dateToJulianDayUT(utcDate);
    const ayanamsaDegrees = calculateLahiriAyanamsa(utcDate);
    const ayanamsaFormatted = formatDms(ayanamsaDegrees).formatted;

    // 1. Ascendant (Lagna) via spherical trigonometry using GAST & true obliquity
    const { tropicalAscendant, lstDegrees } = calculateTropicalAscendant(
        utcDate,
        input.lat,
        input.lng
    );
    const ascSidereal = normalizeDegrees(tropicalAscendant - ayanamsaDegrees);
    const ascSignIndex = Math.floor(ascSidereal / 30) % 12;
    const ascLonInSign = ascSidereal - ascSignIndex * 30;
    const ascNak = getNakshatraAndPada(ascSidereal);
    const ascD9Rashi = getNavamshaRashi(ascSidereal);

    const ascendant = {
        tropicalLongitude: tropicalAscendant,
        siderealLongitude: ascSidereal,
        longitudeInSign: ascLonInSign,
        dms: formatDms(ascLonInSign),
        rashi: RASHIS[ascSignIndex],
        nakshatra: ascNak.nakshatra,
        pada: ascNak.pada,
        d9Rashi: ascD9Rashi,
        lstDegrees,
    };

    // 2. First pass: compute raw longitudes, speeds, retrograde status, and signs
    const raw = {};
    const allPlanetSigns = {};

    for (const id of PLANET_ORDER) {
        const tropical = getTropicalLongitude(id, utcDate, nodeMode);
        const sidereal = normalizeDegrees(tropical - ayanamsaDegrees);
        const signIndex = Math.floor(sidereal / 30) % 12;
        const lonInSign = sidereal - signIndex * 30;
        const speed = getDailySpeed(id, utcDate, nodeMode);
        const isRetrograde =
            id === "Rahu" || id === "Ketu" ? true : id === "Sun" || id === "Moon" ? false : speed < 0;

        raw[id] = { tropical, sidereal, signIndex, lonInSign, speed, isRetrograde };
        allPlanetSigns[id] = signIndex;
    }

    const sunSidereal = raw.Sun.sidereal;

    // 3. Second pass: dignity, combustion, D9, house, aspects, nakshatra
    const planets = {};
    for (const id of PLANET_ORDER) {
        const r = raw[id];
        const meta = PLANET_META[id];
        const house = getWholeSignHouse(r.signIndex, ascSignIndex);
        const nak = getNakshatraAndPada(r.sidereal);
        const combustion = checkCombustion(id, r.sidereal, sunSidereal, r.isRetrograde);
        const dignityInfo = calculateDignity(id, r.signIndex, r.lonInSign, allPlanetSigns);
        const aspectsHouses = getAspectedHouses(id, house);
        const d9Rashi = getNavamshaRashi(r.sidereal);
        const d9House = getWholeSignHouse(d9Rashi.index, ascD9Rashi.index);

        planets[id] = {
            id,
            sanskritName: meta.sanskrit,
            shortCode: meta.short,
            symbol: meta.symbol,
            color: meta.color,
            tropicalLongitude: r.tropical,
            siderealLongitude: r.sidereal,
            longitudeInSign: r.lonInSign,
            dms: formatDms(r.lonInSign),
            rashi: RASHIS[r.signIndex],
            house,
            nakshatra: nak.nakshatra,
            pada: nak.pada,
            nakshatraProgress: nak.progress,
            speed: r.speed,
            isRetrograde: r.isRetrograde,
            isCombust: combustion.isCombust,
            combustionOrb: combustion.orb,
            dignity: dignityInfo.dignity,
            naturalRelationship: dignityInfo.naturalRelationship,
            temporalRelationship: dignityInfo.temporalRelationship,
            aspectsHouses,
            aspectedBy: [],
            conjunctWith: [],
            d9Rashi,
            d9House,
            isVargottama: d9Rashi.index === r.signIndex,
        };
    }

    // 4. Third pass: populate aspectedBy and conjunctWith
    for (const targetId of PLANET_ORDER) {
        const target = planets[targetId];
        for (const otherId of PLANET_ORDER) {
            if (otherId === targetId) continue;
            const other = planets[otherId];
            if (other.rashi.index === target.rashi.index) {
                target.conjunctWith.push(otherId);
            }
            if (other.aspectsHouses.includes(target.house)) {
                target.aspectedBy.push(otherId);
            }
        }
    }

    const planetList = PLANET_ORDER.map((id) => planets[id]);

    // 5. Build D1 and D9 placement lists (including Lagna)
    const d1Chart = [
        {
            id: "Lagna",
            shortCode: "As",
            symbol: "Asc",
            rashiIndex: ascendant.rashi.index,
            house: 1,
            longitudeInSign: ascendant.longitudeInSign,
            isRetrograde: false,
            isCombust: false,
            isVargottama: ascendant.d9Rashi.index === ascendant.rashi.index,
        },
        ...planetList.map((p) => ({
            id: p.id,
            shortCode: p.shortCode,
            symbol: p.symbol,
            rashiIndex: p.rashi.index,
            house: p.house,
            longitudeInSign: p.longitudeInSign,
            isRetrograde: p.isRetrograde,
            isCombust: p.isCombust,
            isVargottama: p.isVargottama,
            dignity: p.dignity,
        })),
    ];

    const d9Chart = [
        {
            id: "Lagna",
            shortCode: "As",
            symbol: "Asc",
            rashiIndex: ascendant.d9Rashi.index,
            house: 1,
            longitudeInSign: ((ascendant.siderealLongitude % (30 / 9)) / (30 / 9)) * 30,
            isRetrograde: false,
            isCombust: false,
            isVargottama: ascendant.d9Rashi.index === ascendant.rashi.index,
        },
        ...planetList.map((p) => ({
            id: p.id,
            shortCode: p.shortCode,
            symbol: p.symbol,
            rashiIndex: p.d9Rashi.index,
            house: p.d9House,
            longitudeInSign: ((p.siderealLongitude % (30 / 9)) / (30 / 9)) * 30,
            isRetrograde: p.isRetrograde,
            isCombust: p.isCombust,
            isVargottama: p.isVargottama,
            dignity: p.dignity,
        })),
    ];

    // 6. Vimshottari Dasha timeline
    const dasha = calculateVimshottariDasha(planets.Moon.siderealLongitude, utcDate, referenceDate);

    // 7. Live Sidereal Transits (Gochar) relative to natal Lagna & Moon
    const transits = calculateCurrentTransits(
        ascendant.rashi.index,
        planets.Moon.rashi.index,
        nodeMode,
        referenceDate
    );

    return {
        input,
        utcDate,
        timezoneOffsetMinutes: offsetMinutes,
        timezoneOffsetFormatted: offsetFormatted,
        julianDayUT,
        ayanamsaDegrees,
        ayanamsaFormatted,
        nodeMode,
        ascendant,
        planets,
        planetList,
        d1Chart,
        d9Chart,
        dasha,
        transits,
    };
}
