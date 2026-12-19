import { OWN_SIGNS, PLANET_ORDER, RASHIS } from "../constants/constants.js";
import { dignityScore, isStrongDignity } from "../engine/dignity.js";
import { getHousesOwnedBy } from "./houseLords.js";
import {
    findNextPeriodsForPlanets,
    formatMonthYear,
    formatPeriodRange,
    getUpcomingAntardashas,
} from "./dashaHelpers.js";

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

const HOUSE_ESSENCE = {
    1: "your identity, confidence, and physical direction",
    2: "your finances, family values, and voice",
    3: "your courage, communication, and self-made skills",
    4: "your home, emotional peace, and inner foundation",
    5: "your creativity, romance, intellect, and children",
    6: "your daily discipline, work pressure, health routines, and rivals",
    7: "your marriage, key partnerships, and public dealings",
    8: "deep transformation, sudden shifts, shared assets, and inner resilience",
    9: "your luck, higher purpose, mentors, and long-horizon vision",
    10: "your career, authority, reputation, and visible achievements",
    11: "your income, ambitions, supportive networks, and long-term gains",
    12: "solitude, letting go, overseas connections, and spiritual depth",
};

const PLANET_IMPACT_ON_DOMAIN = {
    Sun: "puts spotlight, accountability, and leadership pressure on",
    Moon: "heightens emotional sensitivity, intuition, and fluctuation around",
    Mars: "brings urgency, decisive action, and occasional friction into",
    Mercury: "sparks conversations, strategy, paperwork, and recalibration around",
    Jupiter: "opens growth, mentorship, protection, and timely opportunity in",
    Venus: "softens tone, deepens attraction, harmony, and comfort around",
    Saturn: "slows down shortcuts, tests patience, and builds lasting structure in",
    Rahu: "intensifies ambition, unconventional turns, and restless hunger around",
    Ketu: "brings detachment, sudden insight, and shedding of outdated patterns in",
};

const PLANET_CAREER_STYLE = {
    Sun: "leadership roles, governance, executive ownership, or visible independent work",
    Moon: "advisory, psychology, hospitality, consumer-facing strategy, or empathetic creative fields",
    Mars: "engineering, operations, entrepreneurship, real estate, defense, or high-urgency execution",
    Mercury: "technology, analytics, finance, writing, consulting, law, commerce, or product strategy",
    Jupiter: "mentorship, teaching, strategy, legal/ethical leadership, finance, or institutional building",
    Venus: "design, architecture, media, branding, diplomacy, wealth advisory, or aesthetics-led business",
    Saturn: "systems engineering, infrastructure, long-horizon operations, compliance, or institution building",
    Rahu: "emerging tech, global/remote ventures, media disruption, research, or unconventional paths",
    Ketu: "deep research, specialist technical craft, diagnostics, spiritual teaching, or behind-the-scenes mastery",
};

function describePlanetState(pos) {
    const tags = [];
    if (pos.isRetrograde && pos.id !== "Rahu" && pos.id !== "Ketu") tags.push("retrograde");
    if (pos.isCombust) tags.push("combust");
    if (pos.isVargottama) tags.push("Vargottama");
    const suffix = tags.length > 0 ? ` (${tags.join(", ")})` : "";
    return `${pos.id} in ${pos.rashi.name} [${pos.dignity}] in the ${pos.house}${ordinal(pos.house)} house${suffix}`;
}

function strengthLine(pos) {
    if (pos.dignity === "Exalted" || pos.dignity === "Moolatrikona") {
        return `${pos.id} operates with high natural authority and delivers decisive results once activated.`;
    }
    if (pos.dignity === "Own Sign" || pos.dignity === "Great Friend") {
        return `${pos.id} is well-supported and reliably protects its core promise over time.`;
    }
    if (pos.dignity === "Friend" || pos.dignity === "Neutral") {
        return `${pos.id} works steadily, giving proportional reward to conscious effort.`;
    }
    return `${pos.id} asks for extra maturity early on—pressure here tends to forge rare skill and resilience later.`;
}

function navamshaLine(pos) {
    if (pos.isVargottama) {
        return `Because ${pos.id} is Vargottama (same sign ${pos.d9Rashi.name} in both D1 and D9), its promise holds steady instead of fading with age.`;
    }
    if (OWN_SIGNS[pos.id]?.includes(pos.d9Rashi.index)) {
        return `In the D9 Navamsha, ${pos.id} settles into its own sign ${pos.d9Rashi.name}—a classic marker of strength maturing clearly in adulthood.`;
    }
    const exaltSigns = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6, Rahu: 1, Ketu: 7 };
    const debilSigns = { Sun: 6, Moon: 7, Mars: 3, Mercury: 11, Jupiter: 9, Venus: 5, Saturn: 0, Rahu: 7, Ketu: 1 };
    if (exaltSigns[pos.id] === pos.d9Rashi.index) {
        return `In D9 Navamsha, ${pos.id} rises into exaltation (${pos.d9Rashi.name}), promising stronger outcomes in the second half of life than early years suggest.`;
    }
    if (debilSigns[pos.id] === pos.d9Rashi.index) {
        return `In D9 Navamsha, ${pos.id} softens into ${pos.d9Rashi.name}, so clear boundaries and deliberate choices matter more than rushing.`;
    }
    return `In D9 Navamsha, ${pos.id} moves to ${pos.d9Rashi.name} (D9 H${pos.d9House}), adding a distinct inner tone to how this area matures.`;
}

function describeElementNature(element) {
    switch (element) {
        case "Fire":
            return "bold, purpose-driven, and energized by visible momentum";
        case "Earth":
            return "pragmatic, steady, and built for compounding real-world results";
        case "Air":
            return "curious, analytical, and happiest when ideas and dialogue flow freely";
        case "Water":
            return "perceptive, deeply intuitive, and tuned to unspoken emotional undercurrents";
        default:
            return "adaptable and balanced";
    }
}

function getStrengthSummary(chart) {
    const scored = PLANET_ORDER.filter((id) => id !== "Rahu" && id !== "Ketu")
        .map((id) => ({
            id,
            score:
                dignityScore(chart.planets[id].dignity) +
                (chart.planets[id].isVargottama ? 1.5 : 0) +
                ([1, 4, 7, 10].includes(chart.planets[id].house) ? 1 : 0) +
                (chart.planets[id].isCombust ? -1 : 0),
        }))
        .sort((a, b) => b.score - a.score);

    return {
        strongest: scored.slice(0, 2).map((s) => s.id),
        challenged: scored.slice(-1).map((s) => s.id),
    };
}

function domainActivationCheck(periodLord, targetHouses, chart, houseLords) {
    if (!periodLord) return false;
    const pos = chart.planets[periodLord];
    if (!pos) return false;
    if (targetHouses.includes(pos.house)) return true;
    if (pos.aspectsHouses.some((h) => targetHouses.includes(h))) return true;
    const owned = getHousesOwnedBy(periodLord, houseLords);
    return owned.some((h) => targetHouses.includes(h));
}

function buildPresentWhySentence(chart, houseLords, targetHouses, domainLabel) {
    const md = chart.dasha.currentMahadasha;
    const ad = chart.dasha.currentAntardasha;
    if (!md) return `Your natal planetary placements continue to steer ${domainLabel} steadily.`;

    const mdLord = md.lord;
    const adLord = ad?.lord ?? mdLord;
    const mdPos = chart.planets[mdLord];
    const adPos = chart.planets[adLord];

    const mdHits = domainActivationCheck(mdLord, targetHouses, chart, houseLords);
    const adHits = domainActivationCheck(adLord, targetHouses, chart, houseLords);

    const parts = [];
    if (mdHits && adHits) {
        parts.push(
            `Both your active ${mdLord} Mahadasha and ${adLord} Antardasha (${formatPeriodRange(ad)}) directly activate ${domainLabel} right now—which is why this area feels noticeably alive, consequential, and impossible to ignore.`
        );
    } else if (mdHits) {
        parts.push(
            `Your broader ${mdLord} Mahadasha (until ${formatMonthYear(md.endDate)}) keeps ${domainLabel} on the front burner, while ${adLord} Antardasha (${formatPeriodRange(ad)}) filters daily events through ${HOUSE_ESSENCE[adPos.house]}.`
        );
    } else if (adHits) {
        parts.push(
            `Right now, ${adLord} Antardasha (${formatPeriodRange(ad)}) directly triggers ${domainLabel} inside your longer ${mdLord} Mahadasha. That is why themes you could previously keep on autopilot suddenly demand choices or movement.`
        );
    } else {
        parts.push(
            `Neither ${mdLord} nor ${adLord} (${formatPeriodRange(ad)}) hits this domain directly, so changes in ${domainLabel} unfold quietly in the background while your main energy pulls toward ${HOUSE_ESSENCE[mdPos.house]} and ${HOUSE_ESSENCE[adPos.house]}.`
        );
    }

    parts.push(`${adLord} ${PLANET_IMPACT_ON_DOMAIN[adLord]} ${HOUSE_ESSENCE[adPos.house]}.`);

    const tr = chart.transits;
    if (tr) {
        const satHouseLagna = tr.positions.Saturn.houseFromLagna;
        const jupHouseLagna = tr.positions.Jupiter.houseFromLagna;
        if (targetHouses.includes(satHouseLagna)) {
            parts.push(
                `Adding to the present weight, transiting Saturn is currently moving through your ${satHouseLagna}${ordinal(satHouseLagna)} house (${tr.positions.Saturn.rashi.name}), demanding patience, pruning weak commitments, and rewarding mature effort.`
            );
        }
        if (targetHouses.includes(jupHouseLagna)) {
            parts.push(
                `Fortunately, transiting Jupiter is moving through your ${jupHouseLagna}${ordinal(jupHouseLagna)} house (${tr.positions.Jupiter.rashi.name}), bringing perspective, goodwill, and openings to grow.`
            );
        }
    }

    return parts.join(" ");
}

function buildFutureBullets(dasha, houseLords, targetHouses, domainNoun, planetForecastMap) {
    const upcoming = getUpcomingAntardashas(dasha, 3, dasha.referenceDate ?? new Date());
    const bullets = [];
    for (const ad of upcoming) {
        const owned = getHousesOwnedBy(ad.lord, houseLords);
        const triggers = owned.some((h) => targetHouses.includes(h));
        const theme =
            planetForecastMap?.[ad.lord] ??
            `${ad.lord} shifts attention toward ${HOUSE_ESSENCE[owned[0] ?? 1] ?? "personal realignment"}.`;
        bullets.push(
            `${formatPeriodRange(ad)} (${ad.mahadashaLord} / ${ad.lord}): ${triggers ? `Active ${domainNoun} window — ` : ""}${theme}`
        );
    }
    return bullets;
}

function lordCitation(hl, source, implication) {
    return {
        factor: `${hl.house}${ordinal(hl.house)} Lord Placement`,
        statement: `${hl.house}${ordinal(hl.house)} Lord ${hl.lord} in ${hl.placedInSign.name} (${hl.dignity}) in the ${hl.placedInHouse}${ordinal(hl.placedInHouse)} House`,
        source,
        implication,
    };
}

export function generateLifeDomainReports(chart, houseLords, yogas) {
    const p = chart.planets;
    const asc = chart.ascendant;
    const hl = (h) => houseLords[h - 1];
    const { strongest } = getStrengthSummary(chart);
    const tr = chart.transits;

    const dominantYogas = yogas.filter((y) => y.category !== "Dosha / Caution").slice(0, 4);
    const cautionYogas = yogas.filter((y) => y.category === "Dosha / Caution");
    const yogakaraka = houseLords.find((h) => h.functionalRole === "Yogakaraka");

    const activeMaha = chart.dasha.currentMahadasha;
    const activeAntar = chart.dasha.currentAntardasha;
    const nowRef = tr?.date ?? new Date();

    const sadeSatiLine = tr?.sadeSati?.isActive
        ? `You are currently in Sade Sati (${tr.sadeSati.phase}) with Saturn transiting the ${tr.sadeSati.houseFromMoon}${ordinal(tr.sadeSati.houseFromMoon)} house from your Moon—explaining why responsibilities feel heavier and superficial paths are being stripped away.`
        : tr?.dhaiya?.isActive
            ? `Saturn is currently in ${tr.dhaiya.label}, nudging you to reorganize emotional foundations and commit only to what lasts.`
            : tr
                ? `You are outside Sade Sati and Dhaiya right now (Saturn is in your ${tr.positions.Saturn.houseFromMoon}${ordinal(tr.positions.Saturn.houseFromMoon)} from Moon), giving you cleaner breathing room to build steadily.`
                : "";

    const jupTransitLine = tr
        ? tr.jupiterGochar.isFavorable
            ? `Transiting Jupiter in ${tr.positions.Jupiter.rashi.name} (${tr.jupiterGochar.houseFromMoon}${ordinal(tr.jupiterGochar.houseFromMoon)} from Moon) acts as a supportive tailwind for growth, clarity, and timely opportunities.`
            : `Transiting Jupiter in ${tr.positions.Jupiter.rashi.name} (${tr.jupiterGochar.houseFromMoon}${ordinal(tr.jupiterGochar.houseFromMoon)} from Moon) emphasizes preparation, learning, and internal recalibration before the next expansion wave.`
        : "";

    // =========================================================================
    // 1. EXECUTIVE OVERVIEW & CORE IDENTITY
    // =========================================================================
    const h1 = hl(1);
    const lagnaLordPos = p[h1.lord];
    const moon = p.Moon;
    const sun = p.Sun;

    const overviewUpcoming = getUpcomingAntardashas(chart.dasha, 3, nowRef).map((ad) => {
        const adPos = p[ad.lord];
        return `${formatPeriodRange(ad)} (${ad.mahadashaLord} / ${ad.lord}): Focus pivots toward ${HOUSE_ESSENCE[adPos.house]}—${ad.lord} ${PLANET_IMPACT_ON_DOMAIN[ad.lord]} this chapter.`;
    });

    const overview = {
        id: "overview",
        shortTitle: "Overview",
        title: "Executive Overview & Core Identity",
        subtitle: `${asc.rashi.name} (${asc.rashi.sanskrit}) Lagna · ${moon.rashi.name} Moon · ${moon.nakshatra.name} Pada ${moon.pada}`,
        keyIndicators: [
            { label: "Lagna (Ascendant)", value: `${asc.rashi.name} ${asc.dms.shortFormatted}` },
            { label: "Lagna Lord", value: `${h1.lord} (H${lagnaLordPos.house} · ${lagnaLordPos.dignity})` },
            { label: "Active Chapter", value: activeMaha ? `${activeMaha.lord} / ${activeAntar?.lord ?? "—"}` : "—" },
            { label: "Transit Climate", value: tr?.sadeSati?.isActive ? `Sade Sati (${tr.sadeSati.phase.split(" ")[0]})` : tr?.dhaiya?.isActive ? "Saturn Dhaiya" : "Clear of Sade Sati" },
        ],
        executiveSummary: `You are wired to move through life as a ${asc.rashi.name} rising—${describeElementNature(asc.rashi.element)}. Because your chart ruler ${h1.lord} sits in ${lagnaLordPos.rashi.name} in the ${lagnaLordPos.house}${ordinal(lagnaLordPos.house)} house, your real momentum always builds around ${HOUSE_ESSENCE[lagnaLordPos.house]}. Beneath the surface, your Moon in ${moon.rashi.name} (${moon.nakshatra.name} Nakshatra) gives you an emotional compass that is ${moon.nakshatra.quality.toLowerCase()}. ${activeMaha ? `Right now, your ${activeMaha.lord} Mahadasha and ${activeAntar?.lord ?? activeMaha.lord} Antardasha explain why life feels focused on ${HOUSE_ESSENCE[p[activeAntar?.lord ?? activeMaha.lord].house]}.` : ""}`,
        sections: [
            {
                heading: "Why Life Feels the Way It Does Right Now",
                body: `${buildPresentWhySentence(chart, houseLords, [1, h1.placedInHouse], "your personal direction and sense of identity")} ${sadeSatiLine} ${jupTransitLine}`,
            },
            {
                heading: "What Lies Ahead (Next 3 Chapters)",
                body: `Your Vimshottari timeline shows the exact shifts coming up after your current ${activeAntar?.lord ?? "sub"}-period concludes${activeAntar ? ` in ${formatMonthYear(activeAntar.endDate)}` : ""}. Each transition activates a different house of your chart rather than keeping you stuck in the same loop:`,
                bullets: overviewUpcoming,
            },
            {
                heading: "Core Blueprint & Standout Yogas",
                body: `${strengthLine(lagnaLordPos)} ${navamshaLine(lagnaLordPos)} Your strongest functional anchors are ${strongest.join(" and ")}${yogakaraka ? `, with ${yogakaraka.lord} serving as your Yogakaraka (linking career/action with long-term fortune)` : ""}. ${dominantYogas.length > 0 ? `Standout auspicious formations in your chart include ${dominantYogas.map((y) => y.name).join(", ")}.` : "Your growth relies on steady planetary maturity rather than one sudden shortcut."} ${cautionYogas.length > 0 ? `Watch-outs to balance consciously: ${cautionYogas.map((y) => y.name).join(", ")}.` : ""}`,
            },
        ],
        guidance: [
            `Anchor decisions around your ${h1.lord} placement in H${lagnaLordPos.house}—when you invest directly in ${HOUSE_ESSENCE[lagnaLordPos.house]}, momentum multiplies.`,
            `During ${activeAntar?.lord ?? activeMaha?.lord ?? "this"} period, work with its tempo instead of forcing outcomes belonging to the next chapter.`,
            `Use ${moon.nakshatra.name} Nakshatra's edge (${moon.nakshatra.quality.toLowerCase()}) whenever you face uncertainty.`,
        ],
        citations: [
            lordCitation(
                h1,
                "Brihat Parashara Hora Shastra (Ch. 24, Sloka 1–12)",
                "Governs vitality, temperament, and where personal energy naturally concentrates."
            ),
            {
                factor: "Janma Rashi & Nakshatra",
                statement: `Moon in ${moon.rashi.name} (${moon.dignity}), ${moon.nakshatra.name} Pada ${moon.pada}`,
                source: "Brihat Jataka (Ch. 1 & 16) & Phaladeepika (Ch. 2)",
                implication: `Sets instinctive mind and begins the Vimshottari clock with ${chart.dasha.startingLord}.`,
            },
            {
                factor: "Live Saturn & Jupiter Gochar",
                statement: tr
                    ? `Saturn in ${tr.positions.Saturn.rashi.name} (H${tr.positions.Saturn.houseFromMoon} from Moon); Jupiter in ${tr.positions.Jupiter.rashi.name} (H${tr.jupiterGochar.houseFromMoon} from Moon)`
                    : "Current transit snapshot",
                source: "Phaladeepika (Ch. 26, Gochara Phala)",
                implication: "Explains the external emotional pressure and growth tailwinds active right now.",
            },
            ...dominantYogas.slice(0, 2).map((y) => ({
                factor: `Detected Yoga: ${y.name}`,
                statement: y.summary,
                source: y.citation,
                implication: y.effect,
            })),
        ],
    };

    // =========================================================================
    // 2. LOVE, MARRIAGE & RELATIONSHIPS
    // =========================================================================
    const h7 = hl(7);
    const l7Pos = p[h7.lord];
    const venus = p.Venus;
    const jupiter = p.Jupiter;
    const d9AscSign = asc.d9Rashi;
    const d9SeventhSign = RASHIS[(d9AscSign.index + 6) % 12];
    const d9SeventhLord = p[d9SeventhSign.lord];
    const manglik = yogas.find((y) => y.id === "manglik-dosha");
    const gender = chart.input?.gender;
    const spouseKaraka =
        gender === "Female" ? jupiter : gender === "Male" ? venus : venus;
    const spouseKarakaLabel =
        gender === "Female"
            ? "Jupiter (Partner Karaka)"
            : gender === "Male"
                ? "Venus (Partner Karaka)"
                : "Venus (Romance & Bond)";
    const spouseKarakaNote =
        gender === "Female"
            ? `In classical Jyotisha for a female chart, Jupiter (${jupiter.rashi.name}, H${jupiter.house}, ${jupiter.dignity}) serves as the primary partner significator (Bhartri Karaka), while Venus (${venus.rashi.name}, H${venus.house}) colors romance and affection.`
            : gender === "Male"
                ? `In classical Jyotisha for a male chart, Venus (${venus.rashi.name}, H${venus.house}, ${venus.dignity}) serves as the primary partner significator (Kalatra Karaka), while Jupiter (${jupiter.rashi.name}, H${jupiter.house}) anchors ethics and long-term trust.`
                : `Venus (${venus.rashi.name}, H${venus.house}, ${venus.dignity}) governs affection and attraction, while Jupiter (${jupiter.rashi.name}, H${jupiter.house}, ${jupiter.dignity}) anchors trust and shared ethics.`;
    const relTargets = [h7.lord, "Venus", "Jupiter", d9SeventhSign.lord];
    const nextRelWindows = findNextPeriodsForPlanets(chart.dasha, relTargets, 3, nowRef);

    const relationships = {
        id: "relationships",
        shortTitle: "Relationships",
        title: "Love, Marriage & Relationships",
        subtitle: `7th House ${h7.sign.name} · 7th Lord ${h7.lord} · D9 7th Sign ${d9SeventhSign.name}`,
        keyIndicators: [
            { label: "7th Lord", value: `${h7.lord} (H${l7Pos.house} · ${l7Pos.dignity})` },
            { label: spouseKarakaLabel, value: `${spouseKaraka.rashi.name} H${spouseKaraka.house} (${spouseKaraka.dignity})` },
            { label: "Next Key Window", value: nextRelWindows[0] ? formatPeriodRange(nextRelWindows[0]) : "Active Now" },
            { label: "D9 7th Sign", value: `${d9SeventhSign.name} (${d9SeventhSign.lord})` },
        ],
        executiveSummary: `In committed love, your 7th house in ${h7.sign.name} draws you toward partners who are ${describeElementNature(h7.sign.element)}. With 7th lord ${h7.lord} placed in the ${l7Pos.house}${ordinal(l7Pos.house)} house (${l7Pos.rashi.name}), significant relationships naturally intersect with ${HOUSE_ESSENCE[l7Pos.house]}. ${manglik ? `Because ${manglik.name} is present, chemistry tends to feel intense and unapologetic—mutual autonomy is essential.` : `Without classic Lagna Manglik Dosha, your chart leans toward steadier partnership dynamics.`} Cross-checked with D9 Navamsha (${d9SeventhSign.name} 7th), ${isStrongDignity(venus.dignity) || venus.isVargottama || isStrongDignity(l7Pos.dignity) ? "long-term commitment strengthens meaningfully with time" : "honesty and clear pacing early on determine lasting harmony"}.`,
        sections: [
            {
                heading: "Why Relationships Feel This Way Right Now",
                body: `${buildPresentWhySentence(chart, houseLords, [7, 5, h7.placedInHouse], "love, commitment, and partnership")} ${venus.isCombust ? "Because Venus is combust at birth, feelings can run deep privately even when they are hard to articulate aloud—creating occasional misreads until trust feels safe." : ""} ${p.Saturn.house === 7 || p.Saturn.aspectsHouses.includes(7) ? "Saturn's natal touch on the 7th house explains why casual connections rarely satisfy and why serious commitment often arrives later—but lasts far longer once built." : ""}`,
            },
            {
                heading: "What Lies Ahead (Upcoming Relationship Windows)",
                body: `Relationship milestones peak during periods ruled by your 7th lord (${h7.lord}), Venus, Jupiter, or D9 7th lord (${d9SeventhSign.lord}). Your strongest upcoming timing windows are:`,
                bullets: [
                    ...(nextRelWindows.length > 0
                        ? nextRelWindows.map(
                              (w) =>
                                  `${formatPeriodRange(w)} (${w.mahadashaLord} / ${w.lord}): High-signal period for meeting someone significant, deepening commitment, or resolving partnership decisions.`
                          )
                        : buildFutureBullets(chart.dasha, houseLords, [7, 5], "relationship")),
                    `Partner & longevity check: ${navamshaLine(l7Pos)}`,
                ],
            },
            {
                heading: "Compatibility Pattern & D9 Validation",
                body: `${spouseKarakaNote} In the D9 Navamsha (the marriage chart), ${d9SeventhSign.name} rules the 7th house, with its lord ${d9SeventhSign.lord} placed in ${d9SeventhLord.rashi.name} (H${d9SeventhLord.house}) in D1. ${manglik ? `${manglik.summary} ${manglik.effect}` : "Mars operates without classic Lagna Kuja Dosha, supporting healthier conflict resolution."}`,
            },
        ],
        guidance: [
            `Focus on partners whose daily values mirror your D9 7th sign (${d9SeventhSign.name}) rather than surface-level attraction alone.`,
            p.Saturn.aspectsHouses.includes(7) || p.Saturn.house === 7
                ? "Honor Saturn's rule in your chart: never rush commitment under social pressure—your best partnership rewards patience."
                : "Treat open communication during Mercury/Venus sub-periods as a relationship multiplier.",
            `Watch the window ${nextRelWindows[0] ? formatPeriodRange(nextRelWindows[0]) : "of your next Venus/7L period"} for concrete decisions around commitment or clarity.`,
        ],
        citations: [
            lordCitation(
                h7,
                "Brihat Parashara Hora Shastra (Ch. 24, Sloka 73–84)",
                "Reveals partner archetype, where meaningful relationships unfold, and timing."
            ),
            {
                factor: "Kalatra Karaka (Venus)",
                statement: describePlanetState(venus),
                source: "Phaladeepika (Ch. 10, Kalatra Bhava)",
                implication: "Defines affection style, emotional reciprocity, and attraction patterns.",
            },
            {
                factor: "D9 Navamsha Marriage Validation",
                statement: `D9 Lagna ${d9AscSign.name}; D9 7th ${d9SeventhSign.name}; 7L ${h7.lord} in D9 ${l7Pos.d9Rashi.name}`,
                source: "Brihat Parashara Hora Shastra (Ch. 7 & 8)",
                implication: "Confirms how commitment holds up after the initial honeymoon phase.",
            },
            ...(manglik
                ? [{ factor: manglik.name, statement: manglik.summary, source: manglik.citation, implication: manglik.effect }]
                : []),
        ],
    };

    // =========================================================================
    // 3. CAREER, WEALTH & AMBITION
    // =========================================================================
    const h10 = hl(10);
    const h2 = hl(2);
    const h11 = hl(11);
    const l10Pos = p[h10.lord];
    const l2Pos = p[h2.lord];
    const l11Pos = p[h11.lord];
    const rajYoga = yogas.find((y) => y.id === "raj-yoga");
    const dhanaYoga = yogas.find((y) => y.id === "dhana-yoga");
    const careerTargets = [h10.lord, h2.lord, h11.lord, ...(yogakaraka ? [yogakaraka.lord] : [])];
    const nextCareerWindows = findNextPeriodsForPlanets(chart.dasha, careerTargets, 3, nowRef);

    const career = {
        id: "career",
        shortTitle: "Career & Wealth",
        title: "Career, Wealth & Ambition",
        subtitle: `10th House ${h10.sign.name} · 2nd House ${h2.sign.name} · 11th House ${h11.sign.name}`,
        keyIndicators: [
            { label: "10th Lord (Karma)", value: `${h10.lord} (H${l10Pos.house} · ${l10Pos.dignity})` },
            { label: "Wealth Axis", value: `2L ${h2.lord} (H${l2Pos.house}) · 11L ${h11.lord} (H${l11Pos.house})` },
            { label: "Next Career Peak", value: nextCareerWindows[0] ? formatPeriodRange(nextCareerWindows[0]) : "Active Now" },
            { label: "Raja / Dhana Yoga", value: rajYoga || dhanaYoga ? "Present" : "Effort-Driven" },
        ],
        executiveSummary: `Professionally, your 10th house (${h10.sign.name}, ruled by ${h10.lord} in H${l10Pos.house}) points most naturally toward ${PLANET_CAREER_STYLE[h10.lord]}. Because your 10th lord sits in H${l10Pos.house}, lasting authority grows whenever your work connects with ${HOUSE_ESSENCE[l10Pos.house]}. Financial upside is backed by your 2nd lord (${h2.lord} in H${l2Pos.house}) and 11th lord (${h11.lord} in H${l11Pos.house}): ${dhanaYoga ? "Dhana Yoga is active, supporting strong compounding returns during key Dashas." : "wealth accelerates through disciplined skill leverage and strategic income streams."}`,
        sections: [
            {
                heading: "Why Work & Money Feel This Way Right Now",
                body: `${buildPresentWhySentence(chart, houseLords, [10, 2, 11], "your career trajectory and earnings")} ${p.Saturn.house === 10 || p.Saturn.aspectsHouses.includes(10) ? "Saturn's natal link to your 10th house rewards substance over hype—early career progress can feel slower than peers, but mid-career authority becomes unusually durable." : ""}`,
            },
            {
                heading: "What Lies Ahead (Upcoming Career & Wealth Windows)",
                body: `Shifts in role, compensation, visibility, or business traction accelerate whenever your 10th lord (${h10.lord}), 2nd lord (${h2.lord}), or 11th lord (${h11.lord}) takes the microphone. Watch these upcoming windows:`,
                bullets:
                    nextCareerWindows.length > 0
                        ? nextCareerWindows.map(
                              (w) =>
                                  `${formatPeriodRange(w)} (${w.mahadashaLord} / ${w.lord}): ${w.lord === h10.lord ? "Career visibility, title shift, or leadership responsibility rises." : w.lord === h11.lord ? "Income expansion, new networks, and goal payoff accelerate." : w.lord === h2.lord ? "Savings, pricing power, and core financial stabilization come into focus." : "Yogakaraka-backed step up in status and purposeful work."}`
                          )
                        : buildFutureBullets(chart.dasha, houseLords, [10, 2, 11], "career"),
            },
            {
                heading: "Strength, Ambition & Best Role Fit",
                body: `${strengthLine(l10Pos)} ${navamshaLine(l10Pos)} ${rajYoga ? `${rajYoga.name} adds lift: ${rajYoga.summary}` : ""} ${dhanaYoga ? `${dhanaYoga.name} supports earnings: ${dhanaYoga.summary}` : ""} Pair your ${h10.lord}-driven career style with Saturn's placement in H${p.Saturn.house}—the exact arena where persistent, unglamorous consistency compounds into real authority.`,
            },
        ],
        guidance: [
            `Build toward work offering ${PLANET_CAREER_STYLE[h10.lord].split(", ").slice(0, 2).join(" or ")} rather than forcing mismatched roles.`,
            `Use ${nextCareerWindows[0] ? formatPeriodRange(nextCareerWindows[0]) : "your upcoming 10th/11th lord period"} to negotiate raises, launch major work, or pivot ambitiously.`,
            `Keep financial reserves structured around your 2nd lord ${h2.lord} in H${l2Pos.house} so growth compounds cleanly.`,
        ],
        citations: [
            lordCitation(
                h10,
                "Brihat Parashara Hora Shastra (Ch. 24, Sloka 109–120)",
                "Determines career arc, authority, reputation, and public work."
            ),
            lordCitation(h2, "Phaladeepika (Ch. 15, Dhana Bhava)", "Governs retained assets, savings, and pricing power."),
            lordCitation(h11, "Brihat Parashara Hora Shastra (Ch. 24, Sloka 121–132)", "Governs cash flow, income expansion, and networks."),
            ...(rajYoga
                ? [{ factor: rajYoga.name, statement: rajYoga.summary, source: rajYoga.citation, implication: rajYoga.effect }]
                : []),
        ],
    };

    // =========================================================================
    // 4. HEALTH & VITALITY
    // =========================================================================
    const h6 = hl(6);
    const h8 = hl(8);
    const l6Pos = p[h6.lord];
    const l8Pos = p[h8.lord];
    const doshaByElement = {
        Fire: "Pitta-predominant (heat, overdrive, inflammation when pushed)",
        Earth: "Kapha-grounded (strong stamina, sluggishness if sedentary)",
        Air: "Vata-leaning (nervous tension, variable sleep & energy)",
        Water: "Kapha–Vata fluid (emotional absorption affecting physical rest)",
    };

    const health = {
        id: "health",
        shortTitle: "Health & Vitality",
        title: "Health, Constitution & Vitality",
        subtitle: `Tanu (H1) ${asc.rashi.name} · Ari (H6) ${h6.sign.name} · Randhra (H8) ${h8.sign.name}`,
        keyIndicators: [
            { label: "Baseline Vitality", value: `${h1.lord} [${lagnaLordPos.dignity}] H${lagnaLordPos.house}` },
            { label: "Dosha Archetype", value: doshaByElement[asc.rashi.element].split(" ")[0] },
            { label: "6th Lord (Habits)", value: `${h6.lord} (H${l6Pos.house})` },
            { label: "8th Lord (Recovery)", value: `${h8.lord} (H${l8Pos.house})` },
        ],
        executiveSummary: `Your ${asc.rashi.name} Lagna carries a ${doshaByElement[asc.rashi.element]} constitution. Your core stamina reflects Lagna Lord ${h1.lord} in H${lagnaLordPos.house} [${lagnaLordPos.dignity}], while stress shows up first through ${h6.sign.name} (6th house) and ${h8.sign.name} (8th house) rhythms. ${isStrongDignity(lagnaLordPos.dignity) ? "Recovery potential is resilient when you protect basic sleep and rhythm." : "Proactive pacing prevents small dips from snowballing during demanding Dashas."}`,
        sections: [
            {
                heading: "Why Energy & Stress Feel This Way Right Now",
                body: `${buildPresentWhySentence(chart, houseLords, [1, 6, 8], "your energy levels and daily wellness routines")} ${tr?.sadeSati?.isActive ? "Because Sade Sati is active, chronic fatigue usually stems from carrying too many obligations without deliberate recovery buffers." : ""}`,
            },
            {
                heading: "What Lies Ahead (Pacing Windows)",
                body: `Sub-periods ruled by your 6th lord (${h6.lord}) or 8th lord (${h8.lord}) ask for cleaner sleep, moderate exertion, and regular preventive check-ups rather than pushing through burnout:`,
                bullets: buildFutureBullets(chart.dasha, houseLords, [1, 6, 8], "vitality & discipline"),
            },
            {
                heading: "Constitutional Indicators (1st, 6th & 8th Houses)",
                body: `Sun (${sun.rashi.name}, H${sun.house}) reflects baseline physical drive and immunity; Moon (${moon.rashi.name}, H${moon.house}) governs sleep quality and emotional regulation. ${h6.lord} in H${l6Pos.house} highlights how work pressure spills into daily habits, while ${h8.lord} in H${l8Pos.house} shapes deeper recovery cycles.`,
            },
        ],
        guidance: [
            `Respect your ${asc.rashi.element} Lagna rhythm—pair focused output with genuine offline recovery.`,
            `During ${h6.lord} or ${h8.lord} sub-periods, tighten sleep consistency and avoid over-committing.`,
            "Maintain routine medical screenings independently of astrological timing.",
        ],
        disclaimer:
            "Non-Medical Disclaimer: Classical Vedic astrology offers traditional constitutional reflection only—never medical advice, diagnosis, or treatment. Always consult qualified healthcare professionals for health concerns.",
        citations: [
            lordCitation(h1, "Brihat Parashara Hora Shastra (Ch. 24, Sloka 1–12)", "Reflects baseline constitution and vitality."),
            lordCitation(h6, "Phaladeepika (Ch. 15, Ari Bhava)", "Shows daily discipline, stress tolerance, and acute imbalance tendencies."),
            lordCitation(h8, "Brihat Parashara Hora Shastra (Ch. 24, Sloka 85–96)", "Reflects deep recovery and long-term transformative cycles."),
        ],
    };

    // =========================================================================
    // 5. FAMILY, HOME & ROOTS
    // =========================================================================
    const h4 = hl(4);
    const l4Pos = p[h4.lord];
    const h3 = hl(3);
    const h9 = hl(9);
    const relocatedSignal = [3, 9, 12].includes(l4Pos.house);

    const family = {
        id: "family",
        shortTitle: "Family & Home",
        title: "Family, Home & Roots",
        subtitle: `2nd House ${h2.sign.name} (Family) · 4th House ${h4.sign.name} (Home & Peace)`,
        keyIndicators: [
            { label: "Home / Sanctuary", value: `4L ${h4.lord} (H${l4Pos.house})` },
            { label: "Family / Lineage", value: `2L ${h2.lord} (H${l2Pos.house})` },
            { label: "Relocation Signal", value: relocatedSignal ? "Strong (Away / Global)" : "Rooted / Flexible" },
            { label: "Parents & Siblings", value: `3L ${h3.lord} · 9L ${h9.lord}` },
        ],
        executiveSummary: `Your sense of home is ruled by 4th lord ${h4.lord} in ${l4Pos.rashi.name} (H${l4Pos.house}), while family culture flows through 2nd lord ${h2.lord} (H${l2Pos.house}). ${relocatedSignal ? `With the 4th lord placed in a movement-linked house (H${l4Pos.house}), your chart carries a clear signature for thriving away from your birthplace—through study, career relocation, or international living.` : `Your 4th lord supports building deep roots, property stability, and a calm personal sanctuary close to your core community.`} Emotional comfort mirrors your Moon in ${moon.rashi.name} (H${moon.house}).`,
        sections: [
            {
                heading: "Why Family & Home Feel This Way Right Now",
                body: buildPresentWhySentence(chart, houseLords, [2, 4], "family dynamics, living space, and domestic peace"),
            },
            {
                heading: "What Lies Ahead (Home, Move & Property Windows)",
                body: `Domestic moves, property decisions, and family milestones activate most sharply during 4th lord (${h4.lord}) and 2nd lord (${h2.lord}) periods:`,
                bullets: buildFutureBullets(chart.dasha, houseLords, [2, 4, 12], "home & relocation"),
            },
            {
                heading: "Family Culture, Parents & Siblings",
                body: `Communication and shared expectations within family reflect 2nd lord ${h2.lord} [${l2Pos.dignity}]. Sibling ties are steered by 3rd lord ${h3.lord} (H${p[h3.lord].house}) and 11th lord ${h11.lord} (H${l11Pos.house}). Parental heritage shines through the Moon (mother, H${moon.house}) and Sun / 9th lord ${h9.lord} (father, H${p[h9.lord].house}).`,
            },
        ],
        guidance: [
            `Build a home environment tuned to ${h4.sign.element} qualities—calm, grounded, and protective of your mental bandwidth.`,
            relocatedSignal
                ? "Stay open to living farther from your birthplace when opportunity calls; distance often brings clarity and warmer perspective."
                : "Invest patiently in long-term property and domestic foundations during supportive 4th-lord windows.",
            `Choose measured words during tense family conversations (2nd lord ${h2.lord} in H${l2Pos.house}).`,
        ],
        citations: [
            lordCitation(h2, "Brihat Parashara Hora Shastra (Ch. 24, Sloka 13–24)", "Governs family culture, upbringing, speech, and lineage values."),
            lordCitation(h4, "Phaladeepika (Ch. 15, Sukha Bhava)", "Governs inner peace, home, mother, property, and relocation."),
            lordCitation(h3, "Brihat Jataka & BPHS (Ch. 24)", "Illuminates sibling bonds and shared courage."),
        ],
    };

    // =========================================================================
    // 6. SPIRITUAL PATH & DHARMA
    // =========================================================================
    const l9Pos = p[h9.lord];
    const h12 = hl(12);
    const l12Pos = p[h12.lord];
    const ketu = p.Ketu;
    const rahu = p.Rahu;

    const spirituality = {
        id: "spirituality",
        shortTitle: "Spirituality",
        title: "Spiritual Path, Wisdom & Dharma",
        subtitle: `Dharma (H9) ${h9.sign.name} · Moksha (H12) ${h12.sign.name} · Ketu in H${ketu.house}`,
        keyIndicators: [
            { label: "9th Lord (Dharma)", value: `${h9.lord} (H${l9Pos.house} · ${l9Pos.dignity})` },
            { label: "12th Lord (Moksha)", value: `${h12.lord} (H${l12Pos.house} · ${l12Pos.dignity})` },
            { label: "Growth Edge (Rahu)", value: `${rahu.rashi.name} · H${rahu.house}` },
            { label: "Past Mastery (Ketu)", value: `${ketu.rashi.name} · H${ketu.house}` },
        ],
        executiveSummary: `Your karmic compass runs directly along your Rahu–Ketu axis: Ketu in ${ketu.rashi.name} (H${ketu.house}) marks themes you instinctively understand—and must avoid retreating into out of habit—while Rahu in ${rahu.rashi.name} (H${rahu.house}) pulls you toward ${HOUSE_ESSENCE[rahu.house]}, where this lifetime's biggest growth happens. Jupiter in ${jupiter.rashi.name} (H${jupiter.house}) acts as your ethical stabilizer and wisdom guide.`,
        sections: [
            {
                heading: "Why Inner Search Feels This Way Right Now",
                body: buildPresentWhySentence(chart, houseLords, [9, 12], "your sense of meaning, solitude, and higher direction"),
            },
            {
                heading: "What Lies Ahead (Awakening & Purpose Windows)",
                body: `Sub-periods of Jupiter, Ketu, Rahu, or your 9th/12th lords (${h9.lord}, ${h12.lord}) deepen intuition, reshape beliefs, and clarify what truly matters:`,
                bullets: buildFutureBullets(chart.dasha, houseLords, [9, 12], "Dharma & inner growth"),
            },
            {
                heading: "Jupiter, Ketu & Your Natural Practice",
                body: `9th lord ${h9.lord} in H${l9Pos.house} colors how you relate to teachers, philosophy, and integrity. Meanwhile, 12th lord ${h12.lord} in H${l12Pos.house} shows how silence, rest, and letting go restore you. ${navamshaLine(jupiter)}`,
            },
        ],
        guidance: [
            `Stretch consciously toward Rahu in H${rahu.house} (${HOUSE_ESSENCE[rahu.house]}) without losing Ketu's quiet discrimination in H${ketu.house}.`,
            `Choose contemplative practices aligned with ${h12.sign.element} temperament—steady reflection, breathwork, study, or service.`,
            `Listen closely to mentors or philosophy emerging during Jupiter and ${h9.lord} sub-periods.`,
        ],
        citations: [
            lordCitation(h9, "Brihat Parashara Hora Shastra (Ch. 24, Sloka 97–108)", "Reveals Dharma, ethics, mentors, and higher fortune."),
            lordCitation(h12, "Phaladeepika (Ch. 15, Vyaya / Moksha Bhava)", "Governs solitude, release, spiritual insight, and inner peace."),
            {
                factor: "Rahu–Ketu Karmic Axis",
                statement: `Rahu in ${rahu.rashi.name} (H${rahu.house}) ↔ Ketu in ${ketu.rashi.name} (H${ketu.house})`,
                source: "Brihat Parashara Hora Shastra (Ch. 3 & 45)",
                implication: "Defines core evolutionary tension between worldly expansion and inner detachment.",
            },
        ],
    };

    // =========================================================================
    // 7. CURRENT TIMING & DASHA FORECAST
    // =========================================================================
    const mahaLord = activeMaha ? activeMaha.lord : chart.dasha.startingLord;
    const antarLord = activeAntar ? activeAntar.lord : mahaLord;
    const mahaPos = p[mahaLord];
    const antarPos = p[antarLord];
    const mahaOwned = getHousesOwnedBy(mahaLord, houseLords);
    const antarOwned = getHousesOwnedBy(antarLord, houseLords);
    const upcomingAds = getUpcomingAntardashas(chart.dasha, 4, nowRef);

    const mahaPeriodText = activeMaha ? formatPeriodRange(activeMaha) : "Outside 120-yr cycle";
    const antarPeriodText = activeAntar ? formatPeriodRange(activeAntar) : "—";

    const timing = {
        id: "timing",
        shortTitle: "Current Timing",
        title: "Current Timing & Future Forecast",
        subtitle: `Active Period: ${mahaLord} Mahadasha / ${antarLord} Antardasha`,
        keyIndicators: [
            { label: "Active Mahadasha", value: `${mahaLord} (${mahaPeriodText})` },
            { label: "Active Antardasha", value: `${antarLord} (${antarPeriodText})` },
            { label: "Saturn Transit", value: tr ? `${tr.positions.Saturn.rashi.name} (H${tr.positions.Saturn.houseFromMoon} from Mo)` : "—" },
            { label: "Jupiter Transit", value: tr ? `${tr.positions.Jupiter.rashi.name} (H${tr.jupiterGochar.houseFromMoon} from Mo)` : "—" },
        ],
        executiveSummary: `Right now you are living through the **${mahaLord} Mahadasha** (${mahaPeriodText}) and **${antarLord} Antardasha** (${antarPeriodText}). ${mahaLord} sets the multi-year climate by highlighting ${HOUSE_ESSENCE[mahaPos.house]}, while ${antarLord} creates the immediate weather—${antarLord} ${PLANET_IMPACT_ON_DOMAIN[antarLord]} ${HOUSE_ESSENCE[antarPos.house]}. ${sadeSatiLine}`,
        sections: [
            {
                heading: `Why Present Events Are Happening (${mahaLord} / ${antarLord})`,
                body: `In Vimshottari timing, planets deliver the houses they occupy, rule, and aspect. ${mahaLord} sits in ${mahaPos.rashi.name} (H${mahaPos.house}, ${mahaPos.dignity})${mahaOwned.length > 0 ? ` and rules house${mahaOwned.length > 1 ? "s" : ""} ${mahaOwned.join(" & ")}` : " as a shadow node magnifying its sign lord"}. ${antarLord} sits in ${antarPos.rashi.name} (H${antarPos.house}, ${antarPos.dignity})${antarOwned.length > 0 ? ` and rules house${antarOwned.length > 1 ? "s" : ""} ${antarOwned.join(" & ")}` : " as an intensifying nodal catalyst"}. ${jupTransitLine}`,
            },
            {
                heading: "What Happens Next (Upcoming Sub-Periods)",
                body: `Here are the exact upcoming Antardasha shifts ahead so you can plan proactively instead of reacting:`,
                bullets: upcomingAds.map((ad) => {
                    const adPos = p[ad.lord];
                    const owned = getHousesOwnedBy(ad.lord, houseLords);
                    return `${formatPeriodRange(ad)} (${ad.mahadashaLord} / ${ad.lord}): ${ad.lord} ${PLANET_IMPACT_ON_DOMAIN[ad.lord]} ${HOUSE_ESSENCE[adPos.house]}${owned.length > 0 ? ` (also activates H${owned.join(" & H")})` : ""}.`;
                }),
            },
        ],
        guidance: [
            `Maximize ${antarLord}'s current window (${antarPeriodText}) by leaning into constructive action around ${HOUSE_ESSENCE[antarPos.house]}.`,
            `Prepare ahead of ${upcomingAds[0] ? formatMonthYear(upcomingAds[0].startDate) : "the next transition"} when ${upcomingAds[0]?.lord ?? "the next lord"} shifts your primary life focus.`,
            "Cross-check the Dasha Timeline tab to inspect full Antardasha dates across your entire 120-year cycle.",
        ],
        citations: [
            {
                factor: "Mahadasha Lord",
                statement: `${mahaLord} MD (${mahaPeriodText}): ${describePlanetState(mahaPos)}`,
                source: "Brihat Parashara Hora Shastra (Ch. 46 & 47)",
                implication: `Sets overarching chapter around H${mahaPos.house}${mahaOwned.length > 0 ? ` and owned houses ${mahaOwned.join(", ")}` : ""}.`,
            },
            {
                factor: "Antardasha Lord",
                statement: `${antarLord} AD (${antarPeriodText}): ${describePlanetState(antarPos)}`,
                source: "Phaladeepika (Ch. 21, Antardasha Phala)",
                implication: `Triggers near-term events around H${antarPos.house}${antarOwned.length > 0 ? ` and owned houses ${antarOwned.join(", ")}` : ""}.`,
            },
            {
                factor: "Live Gochar (Transits)",
                statement: tr
                    ? `Saturn in ${tr.positions.Saturn.rashi.name} (H${tr.positions.Saturn.houseFromMoon} from Moon); Jupiter in ${tr.positions.Jupiter.rashi.name} (H${tr.jupiterGochar.houseFromMoon} from Moon)`
                    : "Current transits",
                source: "Phaladeepika (Ch. 26)",
                implication: "Modulates how natal Dasha promise manifests right now.",
            },
        ],
    };

    return [overview, relationships, career, health, family, spirituality, timing];
}
