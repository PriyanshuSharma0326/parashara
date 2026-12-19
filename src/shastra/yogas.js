import { EXALTATION_DATA, OWN_SIGNS, PLANET_ORDER, RASHIS } from "../constants/constants.js";
import { getWholeSignHouse, isStrongDignity } from "../engine/dignity.js";

const SEVEN_PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];

function inKendra(house) {
    return [1, 4, 7, 10].includes(house);
}

function inDusthana(house) {
    return [6, 8, 12].includes(house);
}

function mutualAspectOrConjunction(chart, a, b) {
    if (a === b) return false;
    const pa = chart.planets[a];
    const pb = chart.planets[b];
    if (pa.house === pb.house) return true;
    return pa.aspectsHouses.includes(pb.house) && pb.aspectsHouses.includes(pa.house);
}

function strengthFromPlanets(chart, ids) {
    const strongCount = ids.filter((id) => isStrongDignity(chart.planets[id].dignity)).length;
    const weakCount = ids.filter(
        (id) => chart.planets[id].dignity === "Debilitated" || chart.planets[id].isCombust
    ).length;
    if (strongCount >= 1 && weakCount === 0) return "Strong";
    if (weakCount >= ids.length) return "Mild";
    return "Moderate";
}

function ordinal(n) {
    const mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 13) return "th";
    switch (n % 10) {
        case 1:
            return "st";
        case 2:
            return "nd";
        case 3:
            return "rd";
        default:
            return "th";
    }
}

function isBetweenClockwise(lon, start, end) {
    const norm = (x) => ((x % 360) + 360) % 360;
    const a = norm(start);
    const b = norm(end);
    const x = norm(lon);
    if (a <= b) return x >= a && x <= b;
    return x >= a || x <= b;
}

export function detectYogas(chart, houseLords) {
    const yogas = [];
    const p = chart.planets;
    const hl = (house) => houseLords[house - 1];

    // 1. Gajakesari Yoga
    const jupFromMoon = getWholeSignHouse(p.Jupiter.rashi.index, p.Moon.rashi.index);
    if (inKendra(jupFromMoon)) {
        const jupGood = !p.Jupiter.isCombust && p.Jupiter.dignity !== "Debilitated";
        yogas.push({
            id: "gajakesari",
            name: "Gajakesari Yoga",
            sanskritName: "गजकेसरी योग",
            category: "Auspicious",
            strength:
                jupGood && (isStrongDignity(p.Jupiter.dignity) || isStrongDignity(p.Moon.dignity))
                    ? "Strong"
                    : jupGood
                        ? "Moderate"
                        : "Mild",
            planetsInvolved: ["Moon", "Jupiter"],
            housesInvolved: [p.Moon.house, p.Jupiter.house],
            summary: `Jupiter is placed in the ${jupFromMoon}${ordinal(jupFromMoon)} house (Kendra) from the Moon (${p.Moon.rashi.name} → ${p.Jupiter.rashi.name}).`,
            effect: "Bestows clarity of judgment, noble reputation, intellectual poise, resilience through adversity, and respect in counsel or leadership.",
            citation: "Brihat Parashara Hora Shastra (Ch. 36) & Phaladeepika (Ch. 6)",
        });
    }

    // 2. Budhaditya Yoga
    if (p.Sun.rashi.index === p.Mercury.rashi.index) {
        const combustNote = p.Mercury.isCombust
            ? " Note: Mercury is combust, so results manifest more strongly internally or in disciplined fields."
            : " Mercury is free from combustion, strengthening clarity and articulation.";
        yogas.push({
            id: "budhaditya",
            name: "Budhaditya Yoga",
            sanskritName: "बुधादित्य योग",
            category: "Auspicious",
            strength: p.Mercury.isCombust
                ? "Mild"
                : isStrongDignity(p.Sun.dignity) || isStrongDignity(p.Mercury.dignity)
                    ? "Strong"
                    : "Moderate",
            planetsInvolved: ["Sun", "Mercury"],
            housesInvolved: [p.Sun.house],
            summary: `Sun and Mercury conjoin in ${p.Sun.rashi.name} (House ${p.Sun.house}).${combustNote}`,
            effect: "Sharpens analytical intelligence, administrative skill, persuasive communication, and capacity for mastery in scholarly or technical domains.",
            citation: "Brihat Parashara Hora Shastra (Ch. 41) & Saravali",
        });
    }

    // 3. Pancha Mahapurusha Yogas
    const mahapurushaDefs = [
        {
            planet: "Mars",
            name: "Ruchaka Yoga",
            sanskrit: "रुचक योग",
            effect: "Grants courage, strategic command, physical vitality, decisive execution, and natural authority under pressure.",
        },
        {
            planet: "Mercury",
            name: "Bhadra Yoga",
            sanskrit: "भद्र योग",
            effect: "Confers keen intellect, eloquence, mercantile acumen, scholarly depth, and enduring youthfulness of mind.",
        },
        {
            planet: "Jupiter",
            name: "Hamsa Yoga",
            sanskrit: "हंस योग",
            effect: "Indicates moral stature, philosophical wisdom, grace, reverence for truth, and auspicious mentorship.",
        },
        {
            planet: "Venus",
            name: "Malavya Yoga",
            sanskrit: "मालव्य योग",
            effect: "Brings aesthetic refinement, relational harmony, artistic appreciation, material comfort, and gracious diplomacy.",
        },
        {
            planet: "Saturn",
            name: "Shasha Yoga",
            sanskrit: "शश योग",
            effect: "Bestows disciplined perseverance, institutional leadership, fairness, organizational mastery, and enduring achievement.",
        },
    ];

    for (const def of mahapurushaDefs) {
        const pos = p[def.planet];
        const inOwnOrExalt =
            pos.dignity === "Exalted" || pos.dignity === "Moolatrikona" || pos.dignity === "Own Sign";
        if (inOwnOrExalt && inKendra(pos.house)) {
            yogas.push({
                id: `mahapurusha-${def.planet.toLowerCase()}`,
                name: `${def.name} (Pancha Mahapurusha)`,
                sanskritName: def.sanskrit,
                category: "Raja & Dhana",
                strength: pos.isCombust ? "Moderate" : "Strong",
                planetsInvolved: [def.planet],
                housesInvolved: [pos.house],
                summary: `${def.planet} is ${pos.dignity} in ${pos.rashi.name} in the ${pos.house}${ordinal(pos.house)} house (Kendra from Lagna).`,
                effect: def.effect,
                citation: "Brihat Parashara Hora Shastra (Ch. 75) & Phaladeepika (Ch. 6)",
            });
        }
    }

    // 4. Classical Raj Yoga
    const rajPairsSeen = new Set();
    const kendraHouses = [4, 7, 10];
    const trikonaHouses = [5, 9];
    const rajCombinations = [];

    for (const kh of kendraHouses) {
        for (const th of trikonaHouses) {
            const kLord = hl(kh).lord;
            const tLord = hl(th).lord;
            if (kLord === tLord) {
                const key = `yk-${kLord}`;
                if (!rajPairsSeen.has(key)) {
                    rajPairsSeen.add(key);
                    rajCombinations.push({
                        a: kLord,
                        b: kLord,
                        houses: `${kh} & ${th}`,
                        type: "Yogakaraka ownership",
                    });
                }
            } else {
                const key = [kLord, tLord].sort().join("-");
                if (rajPairsSeen.has(key)) continue;
                const kp = p[kLord];
                const tp = p[tLord];
                const isExchange =
                    OWN_SIGNS[kLord].includes(tp.rashi.index) &&
                    OWN_SIGNS[tLord].includes(kp.rashi.index);
                if (kp.house === tp.house) {
                    rajPairsSeen.add(key);
                    rajCombinations.push({ a: kLord, b: tLord, houses: `${kh} & ${th}`, type: `conjunction in H${kp.house}` });
                } else if (isExchange) {
                    rajPairsSeen.add(key);
                    rajCombinations.push({ a: kLord, b: tLord, houses: `${kh} & ${th}`, type: "sign exchange (Parivartana)" });
                } else if (mutualAspectOrConjunction(chart, kLord, tLord)) {
                    rajPairsSeen.add(key);
                    rajCombinations.push({ a: kLord, b: tLord, houses: `${kh} & ${th}`, type: "mutual Drishti" });
                }
            }
        }
    }

    const lagnaLord = hl(1).lord;
    for (const th of trikonaHouses) {
        const tLord = hl(th).lord;
        if (lagnaLord === tLord) continue;
        const key = [lagnaLord, tLord].sort().join("-");
        if (rajPairsSeen.has(key)) continue;
        const lp = p[lagnaLord];
        const tp = p[tLord];
        const isExchange =
            OWN_SIGNS[lagnaLord].includes(tp.rashi.index) &&
            OWN_SIGNS[tLord].includes(lp.rashi.index);
        if (lp.house === tp.house) {
            rajPairsSeen.add(key);
            rajCombinations.push({ a: lagnaLord, b: tLord, houses: `1 & ${th}`, type: `conjunction in H${lp.house}` });
        } else if (isExchange) {
            rajPairsSeen.add(key);
            rajCombinations.push({ a: lagnaLord, b: tLord, houses: `1 & ${th}`, type: "sign exchange (Parivartana)" });
        } else if (mutualAspectOrConjunction(chart, lagnaLord, tLord)) {
            rajPairsSeen.add(key);
            rajCombinations.push({ a: lagnaLord, b: tLord, houses: `1 & ${th}`, type: "mutual Drishti" });
        }
    }

    if (rajCombinations.length > 0) {
        const top = rajCombinations.slice(0, 3);
        const involved = Array.from(new Set(top.flatMap((c) => [c.a, c.b])));
        const houses = Array.from(new Set(involved.map((id) => p[id].house)));
        yogas.push({
            id: "raj-yoga",
            name: rajCombinations.length > 1 ? `Raj Yoga (${rajCombinations.length} Formations)` : "Raj Yoga",
            sanskritName: "राज योग",
            category: "Raja & Dhana",
            strength: strengthFromPlanets(chart, involved),
            planetsInvolved: involved,
            housesInvolved: houses,
            summary:
                top
                    .map((c) =>
                        c.a === c.b
                            ? `${c.a} is Yogakaraka owning houses ${c.houses}`
                            : `${c.a} & ${c.b} (lords of ${c.houses}) form ${c.type}`
                    )
                    .join("; ") + ".",
            effect: "Unites action (Kendra) with fortune and purpose (Trikona), conferring rise in stature, influence, and meaningful attainment—especially during the Dashas of participating lords.",
            citation: "Brihat Parashara Hora Shastra (Ch. 39 & 41)",
        });
    }

    // 5. Dhana Yoga
    const wealthHouses = [2, 5, 9, 11];
    const dhanaLinks = [];
    const dhanaPlanets = new Set();
    const dhanaSeen = new Set();
    for (let i = 0; i < wealthHouses.length; i++) {
        for (let j = i + 1; j < wealthHouses.length; j++) {
            const h1 = wealthHouses[i];
            const h2 = wealthHouses[j];
            const l1 = hl(h1).lord;
            const l2 = hl(h2).lord;
            if (l1 === l2) continue;
            const key = [l1, l2].sort().join("-");
            if (dhanaSeen.has(key)) continue;
            const isExchange =
                OWN_SIGNS[l1].includes(p[l2].rashi.index) &&
                OWN_SIGNS[l2].includes(p[l1].rashi.index);
            if (p[l1].house === p[l2].house) {
                dhanaSeen.add(key);
                dhanaLinks.push(`${h1}L ${l1} & ${h2}L ${l2} conjoin in H${p[l1].house}`);
                dhanaPlanets.add(l1);
                dhanaPlanets.add(l2);
            } else if (isExchange) {
                dhanaSeen.add(key);
                dhanaLinks.push(`${h1}L ${l1} & ${h2}L ${l2} exchange signs`);
                dhanaPlanets.add(l1);
                dhanaPlanets.add(l2);
            } else if (mutualAspectOrConjunction(chart, l1, l2)) {
                dhanaSeen.add(key);
                dhanaLinks.push(`${h1}L ${l1} & ${h2}L ${l2} mutually aspect`);
                dhanaPlanets.add(l1);
                dhanaPlanets.add(l2);
            }
        }
    }
    if (dhanaLinks.length > 0) {
        const involved = Array.from(dhanaPlanets);
        yogas.push({
            id: "dhana-yoga",
            name: "Dhana Yoga",
            sanskritName: "धन योग",
            category: "Raja & Dhana",
            strength: strengthFromPlanets(chart, involved),
            planetsInvolved: involved,
            housesInvolved: Array.from(new Set(involved.map((id) => p[id].house))),
            summary: dhanaLinks.slice(0, 3).join("; ") + ".",
            effect: "Links wealth-generating houses (2, 5, 9, 11), supporting resource accumulation, financial resilience, and return on skilled effort across active Dashas.",
            citation: "Brihat Parashara Hora Shastra (Ch. 41)",
        });
    }

    // 6. Vipareeta Raj Yoga
    const vryMap = [
        { house: 6, name: "Harsha Yoga", sanskrit: "हर्ष योग" },
        { house: 8, name: "Sarala Yoga", sanskrit: "सरल योग" },
        { house: 12, name: "Vimala Yoga", sanskrit: "विमल योग" },
    ];
    for (const item of vryMap) {
        const lord = hl(item.house).lord;
        const placed = p[lord].house;
        if (inDusthana(placed)) {
            yogas.push({
                id: `vry-${item.house}`,
                name: `${item.name} (Vipareeta Raj Yoga)`,
                sanskritName: item.sanskrit,
                category: "Raja & Dhana",
                strength: placed === item.house ? "Strong" : "Moderate",
                planetsInvolved: [lord],
                housesInvolved: [item.house, placed],
                summary: `${item.house}${ordinal(item.house)} lord ${lord} is placed in the ${placed}${ordinal(placed)} house (a Dusthana).`,
                effect: "Turns adversity, sudden shifts, or competition into eventual uplift and independence, rewarding resilience through unconventional paths.",
                citation: "Phaladeepika (Ch. 6) & Uttara Kalamrita",
            });
        }
    }

    // 7. Parivartana Yoga
    const exchangeSeen = new Set();
    for (let i = 0; i < SEVEN_PLANETS.length; i++) {
        for (let j = i + 1; j < SEVEN_PLANETS.length; j++) {
            const a = SEVEN_PLANETS[i];
            const b = SEVEN_PLANETS[j];
            if (p[a].rashi.index === p[b].rashi.index) continue;
            const key = `${a}-${b}`;
            if (exchangeSeen.has(key)) continue;
            if (OWN_SIGNS[a].includes(p[b].rashi.index) && OWN_SIGNS[b].includes(p[a].rashi.index)) {
                exchangeSeen.add(key);
                const hA = p[a].house;
                const hB = p[b].house;
                const isDainya = inDusthana(hA) || inDusthana(hB);
                const isKhala = !isDainya && (hA === 3 || hB === 3);
                const kind = isDainya ? "Dainya" : isKhala ? "Khala" : "Maha";
                yogas.push({
                    id: `parivartana-${a.toLowerCase()}-${b.toLowerCase()}`,
                    name: `${kind} Parivartana Yoga`,
                    sanskritName: "परिवर्तन योग",
                    category: isDainya ? "Dosha / Caution" : "Raja & Dhana",
                    strength: isDainya ? "Moderate" : "Strong",
                    planetsInvolved: [a, b],
                    housesInvolved: [hA, hB],
                    summary: `${a} (in ${p[a].rashi.name}, H${hA}) and ${b} (in ${p[b].rashi.name}, H${hB}) mutually occupy each other's signs.`,
                    effect:
                        kind === "Maha"
                            ? "Creates a powerful feedback loop binding both houses together—fostering growth, protection, and amplified attainment in both domains."
                            : kind === "Khala"
                                ? "Brings alternating periods of effort and breakthrough, rewarding steady persistence and pragmatic adaptability."
                                : "Intertwines challenging and constructive themes, calling for conscious boundary-setting before gains stabilize.",
                    citation: "Phaladeepika (Ch. 6) & Brihat Parashara Hora Shastra",
                });
            }
        }
    }

    // 8. Chandra-Mangala Yoga
    if (mutualAspectOrConjunction(chart, "Moon", "Mars")) {
        yogas.push({
            id: "chandra-mangala",
            name: "Chandra-Mangala Yoga",
            sanskritName: "चन्द्र-मंगल योग",
            category: "Raja & Dhana",
            strength: strengthFromPlanets(chart, ["Moon", "Mars"]),
            planetsInvolved: ["Moon", "Mars"],
            housesInvolved: Array.from(new Set([p.Moon.house, p.Mars.house])),
            summary:
                p.Moon.house === p.Mars.house
                    ? `Moon and Mars conjoin in ${p.Moon.rashi.name} (House ${p.Moon.house}).`
                    : `Moon (H${p.Moon.house}) and Mars (H${p.Mars.house}) exchange mutual Drishti.`,
            effect: "Unites emotional drive with decisive action, fueling enterprise, financial resourcefulness, and bold execution—best balanced with patience.",
            citation: "Brihat Jataka & Phaladeepika (Ch. 6)",
        });
    }

    // 9. Neecha Bhanga Raja Yoga
    for (const id of SEVEN_PLANETS) {
        const pos = p[id];
        if (pos.dignity !== "Debilitated") continue;
        const debilSign = pos.rashi.index;
        const signLord = RASHIS[debilSign].lord;
        const exaltPlanet = SEVEN_PLANETS.find((pid) => EXALTATION_DATA[pid].sign === debilSign);

        const reasons = [];
        const lordPos = p[signLord];
        if (
            inKendra(lordPos.house) ||
            inKendra(getWholeSignHouse(lordPos.rashi.index, p.Moon.rashi.index))
        ) {
            reasons.push(`sign lord ${signLord} sits in a Kendra (H${lordPos.house})`);
        }
        if (exaltPlanet) {
            const exPos = p[exaltPlanet];
            if (
                inKendra(exPos.house) ||
                inKendra(getWholeSignHouse(exPos.rashi.index, p.Moon.rashi.index))
            ) {
                reasons.push(`exaltation lord ${exaltPlanet} sits in a Kendra (H${exPos.house})`);
            }
        }
        if (pos.aspectedBy.includes(signLord)) {
            reasons.push(`sign lord ${signLord} aspects ${id}`);
        }
        if (
            pos.d9Rashi.index === EXALTATION_DATA[id].sign ||
            OWN_SIGNS[id].includes(pos.d9Rashi.index)
        ) {
            reasons.push(
                `${id} regains ${pos.d9Rashi.index === EXALTATION_DATA[id].sign ? "exaltation" : "own sign"} in D9 Navamsha`
            );
        }

        if (reasons.length > 0) {
            yogas.push({
                id: `neecha-bhanga-${id.toLowerCase()}`,
                name: `Neecha Bhanga Raja Yoga (${id})`,
                sanskritName: "नीचभंग राजयोग",
                category: "Raja & Dhana",
                strength: reasons.length >= 2 ? "Strong" : "Moderate",
                planetsInvolved: [id, signLord],
                housesInvolved: [pos.house, lordPos.house],
                summary: `${id}'s debilitation in ${pos.rashi.name} is cancelled because ${reasons.slice(0, 2).join(" and ")}.`,
                effect: "Transforms early setbacks or self-doubt in the planet's domain into remarkable mastery, grit, and later-life prominence.",
                citation: "Phaladeepika (Ch. 7, Sloka 26–30)",
            });
        }
    }

    // 10. Chandra Adhi Yoga
    const beneficsFromMoon = ["Jupiter", "Venus", "Mercury"].filter((pid) => {
        const hFromMoon = getWholeSignHouse(p[pid].rashi.index, p.Moon.rashi.index);
        return [6, 7, 8].includes(hFromMoon);
    });
    if (beneficsFromMoon.length >= 2) {
        yogas.push({
            id: "adhi-yoga",
            name: "Chandra Adhi Yoga",
            sanskritName: "चन्द्र अधि योग",
            category: "Auspicious",
            strength: beneficsFromMoon.length === 3 ? "Strong" : "Moderate",
            planetsInvolved: ["Moon", ...beneficsFromMoon],
            housesInvolved: beneficsFromMoon.map((id) => p[id].house),
            summary: `${beneficsFromMoon.join(", ")} occupy the 6th, 7th, or 8th houses from the Moon.`,
            effect: "Supports poise, diplomacy, trustworthiness, and the capacity to overcome rivals through wisdom and composure.",
            citation: "Brihat Parashara Hora Shastra (Ch. 37)",
        });
    }

    // 11. Ubhayachari Yoga
    const nonMoonOthers = ["Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
    const in2FromSun = nonMoonOthers.filter(
        (pid) => getWholeSignHouse(p[pid].rashi.index, p.Sun.rashi.index) === 2
    );
    const in12FromSun = nonMoonOthers.filter(
        (pid) => getWholeSignHouse(p[pid].rashi.index, p.Sun.rashi.index) === 12
    );
    if (in2FromSun.length > 0 && in12FromSun.length > 0) {
        yogas.push({
            id: "ubhayachari",
            name: "Ubhayachari Yoga",
            sanskritName: "उभयचारी योग",
            category: "Auspicious",
            strength: "Moderate",
            planetsInvolved: ["Sun", ...in2FromSun, ...in12FromSun],
            housesInvolved: [p.Sun.house],
            summary: `Sun is flanked in the 2nd (${in2FromSun.join(", ")}) and 12th (${in12FromSun.join(", ")}) houses from itself.`,
            effect: "Produces balanced judgment, steady vitality, eloquence, and capacity to bear responsibility calmly.",
            citation: "Phaladeepika (Ch. 6)",
        });
    }

    // 12. Vargottama Alignment
    const vargottamaPlanets = PLANET_ORDER.filter((id) => p[id].isVargottama);
    const ascVargottama = chart.ascendant.rashi.index === chart.ascendant.d9Rashi.index;
    if (vargottamaPlanets.length >= 2 || (ascVargottama && vargottamaPlanets.length >= 1)) {
        yogas.push({
            id: "vargottama",
            name: "Vargottama Alignment",
            sanskritName: "वर्गोत्तम",
            category: "Spiritual",
            strength: vargottamaPlanets.length >= 3 ? "Strong" : "Moderate",
            planetsInvolved: vargottamaPlanets,
            housesInvolved: Array.from(new Set(vargottamaPlanets.map((id) => p[id].house))),
            summary: `${ascVargottama ? "Lagna, " : ""}${vargottamaPlanets.join(", ")} occupy the exact same sign in both D1 (Rashi) and D9 (Navamsha).`,
            effect: "Greatly stabilizes planetary promise, conferring authenticity, consistency between inner intent and outer action, and enduring strength.",
            citation: "Brihat Jataka & Phaladeepika (Ch. 3)",
        });
    }

    // 13. Manglik (Kuja) Dosha with classical mitigation checks
    const manglikHouses = [1, 2, 4, 7, 8, 12];
    const marsHouseLagna = p.Mars.house;
    const marsHouseMoon = getWholeSignHouse(p.Mars.rashi.index, p.Moon.rashi.index);
    const fromLagna = manglikHouses.includes(marsHouseLagna);
    const fromMoon = manglikHouses.includes(marsHouseMoon);

    if (fromLagna) {
        const cancellations = [];
        if (
            p.Mars.dignity === "Own Sign" ||
            p.Mars.dignity === "Exalted" ||
            p.Mars.dignity === "Moolatrikona"
        ) {
            cancellations.push(`Mars is ${p.Mars.dignity} in ${p.Mars.rashi.name}`);
        }
        if (p.Jupiter.house === p.Mars.house || p.Mars.aspectedBy.includes("Jupiter")) {
            cancellations.push("Jupiter conjoins or aspects Mars");
        }
        if (
            (marsHouseLagna === 1 && p.Mars.rashi.index === 0) ||
            (marsHouseLagna === 4 && p.Mars.rashi.index === 7) ||
            (marsHouseLagna === 7 && p.Mars.rashi.index === 9) ||
            (marsHouseLagna === 8 && p.Mars.rashi.index === 3) ||
            (marsHouseLagna === 12 && p.Mars.rashi.index === 8)
        ) {
            cancellations.push("classical sign-based exception applies");
        }
        if (chart.ascendant.rashi.index === 3 || chart.ascendant.rashi.index === 4) {
            cancellations.push(`Mars is Yogakaraka for ${chart.ascendant.rashi.name} Lagna`);
        }

        yogas.push({
            id: "manglik-dosha",
            name: cancellations.length > 0 ? "Manglik Dosha (Mitigated)" : "Manglik (Kuja) Dosha",
            sanskritName: "मांगलिक दोष",
            category: "Dosha / Caution",
            strength:
                cancellations.length > 0
                    ? "Mild"
                    : marsHouseLagna === 7 || marsHouseLagna === 8
                        ? "Strong"
                        : "Moderate",
            planetsInvolved: ["Mars"],
            housesInvolved: [marsHouseLagna],
            summary: `Mars occupies house ${marsHouseLagna} from Lagna${fromMoon ? ` (and house ${marsHouseMoon} from Moon)` : ""}.${cancellations.length > 0 ? ` Mitigated: ${cancellations.join("; ")}.` : ""}`,
            effect:
                cancellations.length > 0
                    ? "Brings assertive energy and high expectations in partnership, softened substantially by classical mitigating factors."
                    : "Heightens passion, directness, and sensitivity to autonomy in close partnerships; thrives with conscious communication and mutual respect.",
            citation: "Brihat Parashara Hora Shastra (Ch. 81) & Muhurta Chintamani",
        });
    }

    // 14. Kemadruma Yoga with Bhanga checks
    const nonLuminaPlanets = ["Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
    const flankingMoon = nonLuminaPlanets.filter((pid) => {
        const h = getWholeSignHouse(p[pid].rashi.index, p.Moon.rashi.index);
        return h === 2 || h === 12;
    });
    if (flankingMoon.length === 0) {
        const bhangaReasons = [];
        if (inKendra(p.Moon.house)) bhangaReasons.push(`Moon is in Kendra (H${p.Moon.house})`);
        const kendraFromMoon = nonLuminaPlanets.filter((pid) =>
            inKendra(getWholeSignHouse(p[pid].rashi.index, p.Moon.rashi.index))
        );
        if (kendraFromMoon.length > 0) {
            bhangaReasons.push(`${kendraFromMoon.join(", ")} sit in Kendra from Moon`);
        }
        if (p.Moon.conjunctWith.some((id) => nonLuminaPlanets.includes(id))) {
            bhangaReasons.push("Moon is conjoined with a Graha");
        }
        yogas.push({
            id: "kemadruma",
            name: bhangaReasons.length > 0 ? "Kemadruma Yoga (Cancelled / Bhanga)" : "Kemadruma Yoga",
            sanskritName: "केमद्रुम योग",
            category: "Dosha / Caution",
            strength: bhangaReasons.length > 0 ? "Mild" : "Moderate",
            planetsInvolved: ["Moon"],
            housesInvolved: [p.Moon.house],
            summary: `No non-luminary Graha flanks the Moon in the 2nd or 12th sign from it.${bhangaReasons.length > 0 ? ` Cancelled (Bhanga) because ${bhangaReasons.join("; ")}.` : ""}`,
            effect:
                bhangaReasons.length > 0
                    ? "May create periods of inner solitude or self-reliance, yet classical cancellation protects emotional resilience and life support."
                    : "Calls for cultivating steady emotional anchors, community ties, and reflective self-care to counter occasional feelings of isolation.",
            citation: "Phaladeepika (Ch. 6) & Brihat Jataka (Ch. 13)",
        });
    }

    // 15. Kala Sarpa Yoga / Dosha
    const rahuLon = p.Rahu.siderealLongitude;
    const ketuLon = p.Ketu.siderealLongitude;
    const allOnArcA = SEVEN_PLANETS.every((id) =>
        isBetweenClockwise(p[id].siderealLongitude, rahuLon, ketuLon)
    );
    const allOnArcB = SEVEN_PLANETS.every((id) =>
        isBetweenClockwise(p[id].siderealLongitude, ketuLon, rahuLon)
    );
    if (allOnArcA || allOnArcB) {
        yogas.push({
            id: "kala-sarpa",
            name: "Kala Sarpa Yoga",
            sanskritName: "काल सर्प योग",
            category: "Dosha / Caution",
            strength: "Moderate",
            planetsInvolved: ["Rahu", "Ketu"],
            housesInvolved: [p.Rahu.house, p.Ketu.house],
            summary: `All seven classical planets fall on one side of the Rahu (H${p.Rahu.house}) – Ketu (H${p.Ketu.house}) nodal axis.`,
            effect: "A modern classical synthesis noting intense karmic focus, strong swings between ambition and detachment, and deep evolutionary momentum once awareness matures.",
            citation: "Modern Classical Synthesis (Rahu–Ketu Axis Principles, BPHS)",
        });
    }

    return yogas;
}
