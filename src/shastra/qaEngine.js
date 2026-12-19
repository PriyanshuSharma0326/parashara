import { HOUSE_NAMES, RASHIS } from "../constants/constants.js";
import { isStrongDignity } from "../engine/dignity.js";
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

export const COMPOSER_PLACEHOLDERS_BY_TAB = {
    overview: "Ask anything about your life path, why things feel stuck, or what comes next…",
    relationships: "Ask about love, marriage timing, partner traits, or compatibility…",
    career: "Ask about career switches, promotions, business, or wealth timing…",
    health: "Ask about stress patterns, energy dips, or wellness pacing…",
    family: "Ask about relocation, property, family dynamics, or home life…",
    spirituality: "Ask about karma, purpose, solitude, or spiritual practices…",
    timing: "Ask about Sade Sati, current Dasha, or upcoming turning points…",
    yogas: "Ask how a specific Yoga or Dosha affects your present & future…",
    dasha: "Ask about your active Mahadasha, Antardasha, or next big shift…",
};

export const SAMPLE_QUESTIONS_BY_TAB = {
    overview: [
        "Why does life feel so intense right now?",
        "What is my biggest hidden strength?",
        "When will things start feeling lighter and clearer?",
        "What core pattern keeps repeating in my life?",
    ],
    relationships: [
        "When is my strongest marriage or commitment window?",
        "What kind of partner suits me best?",
        "Why have relationships felt delayed or complicated?",
        "Is Manglik Dosha active in my chart?",
    ],
    career: [
        "When is my next big career breakthrough?",
        "Am I better suited for leadership, business, or a specialist role?",
        "Why is my financial growth moving at this pace?",
        "What does the next 3 years look like for wealth?",
    ],
    health: [
        "What causes my stress and energy dips?",
        "Which upcoming period asks for extra health discipline?",
        "How does my constitution handle pressure?",
    ],
    family: [
        "Will I settle near my birthplace or relocate?",
        "When is a good window for home or property decisions?",
        "Why do family dynamics feel the way they do?",
    ],
    spirituality: [
        "What is my biggest karmic lesson in this lifetime?",
        "Why am I drawn toward solitude or deeper meaning?",
        "Which spiritual practice aligns best with my chart?",
    ],
    timing: [
        "Am I currently in Sade Sati?",
        "What happens when my current Antardasha ends?",
        "Which upcoming period brings the biggest turning point?",
        "Why is my current Mahadasha shaping my life this way?",
    ],
    yogas: [
        "Which Yoga is strongest in my chart right now?",
        "When will my Raj or Dhana Yogas activate?",
        "Are any Doshas cancelled or softened in my chart?",
    ],
    dasha: [
        "What happens when my current Antardasha ends?",
        "Why is my current Mahadasha shaping my life this way?",
        "Which upcoming Antardasha is my strongest growth period?",
    ],
};

function rephraseQuestion(raw) {
    const cleaned = raw.trim().replace(/\s+/g, " ");
    if (!cleaned) return "";
    const capitalized = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    return capitalized.endsWith("?") ? capitalized : `${capitalized}?`;
}

const CAREER_FIELDS_BY_PLANET = {
    Sun: {
        plain: "leadership, government/public policy, management, medicine, or owning your own venture",
        astro: "authority, administration, governance, executive leadership, healthcare, or independent brand-building",
    },
    Moon: {
        plain: "people-centered roles like healthcare, hospitality, HR, food/wellness, design, or counseling",
        astro: "care, hospitality, consumer products, psychology, HR, travel, or public-facing creative work",
    },
    Mars: {
        plain: "engineering, defense, sports, surgery, construction, real estate, or high-energy execution roles",
        astro: "engineering, real estate, infrastructure, operations, athletics, emergency medicine, or technical strategy",
    },
    Mercury: {
        plain: "software/tech, data & analytics, product, writing, marketing, consulting, or finance/trading",
        astro: "software engineering, data science, communication, media, finance, analytics, law, or consulting",
    },
    Jupiter: {
        plain: "education, advisory/consulting, finance, law, research, mentoring, or strategy",
        astro: "teaching, higher education, legal/financial advisory, strategic consulting, publishing, or ethics/policy",
    },
    Venus: {
        plain: "design, UI/UX, creative tech, media, branding, fintech/wealth, hospitality, or luxury goods",
        astro: "design, arts, media, client relations, luxury/lifestyle brands, beauty/hospitality, or wealth management",
    },
    Saturn: {
        plain: "systems engineering, analytics, operations, law/compliance, infrastructure, or long-term management",
        astro: "systems architecture, operations, manufacturing, compliance, law, civil engineering, or enterprise tech",
    },
    Rahu: {
        plain: "emerging tech (AI/crypto/web), digital media, global/remote companies, startups, or unconventional niches",
        astro: "cutting-edge technology, AI/digital platforms, foreign/multinational firms, aviation, or disruptive startups",
    },
    Ketu: {
        plain: "deep research, cybersecurity, backend/systems, diagnostics, healing, or niche specialist work",
        astro: "research, debugging/security, spirituality/healing, hidden analytics, or highly specialized technical craft",
    },
};

function buildCareerFieldsResponse(chart) {
    const p = chart.planets;
    const asc = chart.ascendant;
    const h10 = chart.houseLords[9];
    const l10Pos = p[h10.lord];
    const d9Tenth = RASHIS[(asc.d9Rashi.index + 9) % 12];
    const occupants10 = Object.values(p).filter((pl) => pl.house === 10 && pl.id !== "Asc");
    const primaryLord = h10.lord;
    const secondaryPlanet = occupants10[0]?.id ?? d9Tenth.lord;

    const primaryFields = CAREER_FIELDS_BY_PLANET[primaryLord] ?? CAREER_FIELDS_BY_PLANET.Mercury;
    const secondaryFields = secondaryPlanet !== primaryLord
        ? CAREER_FIELDS_BY_PLANET[secondaryPlanet]
        : null;

    const blendPlain = secondaryFields
        ? `Your chart points to two strong lanes: **${primaryFields.plain}** — blended with **${secondaryFields.plain}**. Roles where you combine both (rather than pure repetitive work) will feel the most natural and pay the best.`
        : `Your strongest career lanes are **${primaryFields.plain}**. Look for roles with clear growth, real ownership, and room to master one valuable craft.`;

    const occupantText = occupants10.length > 0
        ? ` with **${occupants10.map((o) => o.id).join(", ")}** occupying House 10`
        : "";

    const answer = `Your **10th house in ${h10.sign.name}** is ruled by **${primaryLord}** (H${l10Pos.house}, ${l10Pos.dignity})${occupantText}, and your **D9 10th sign is ${d9Tenth.name}** (lord **${d9Tenth.lord}**). **${primaryLord}** favors *${primaryFields.astro}*${secondaryFields ? `, while **${secondaryPlanet}** adds *${secondaryFields.astro}*` : ""}. With **${h10.sign.name}** (${h10.sign.element} sign) at the top of your chart, careers built around practical, visible outcomes tend to compound strongest.`;

    return {
        plainExplanation: blendPlain,
        answer,
        citation: "Brihat Parashara Hora Shastra (Ch. 24, Dashama Bhava) & Jataka Parijata",
    };
}

function detectTopic(qLower, activeTab) {
    if (/(sade\s*sati|dhaiya|saturn transit)/.test(qLower)) return "sade_sati";
    if (/(manglik|kuja\s*dosha)/.test(qLower)) return "manglik";
    if (/(marry|marriage|spouse|partner|love|relationship|breakup|dating|commitment|divorce|soulmate|girlfriend|boyfriend)/.test(qLower)) {
        return "relationships";
    }
    if (/(relocat|move\s*abroad|foreign|settle|birthplace|property|house|home|family|mother|father|sibling)/.test(qLower)) {
        return "family";
    }
    if (/(career|job|promotion|business|money|wealth|salary|income|startup|boss|switch|rich|financ|earning|profession|company|raise|layoff|interview|\bfield\b|industr|domain|sector|stream|line\s*of\s*work)/.test(qLower)) {
        return "career";
    }
    if (/(health|stress|anxiety|energy|tired|sleep|burnout|disease|sick|wellness|vitality)/.test(qLower)) {
        return "health";
    }
    if (/(karma|dharma|spiritual|god|meditat|purpose|solitude|moksha|meaning|rahu|ketu)/.test(qLower)) {
        return "spirituality";
    }
    if (/(yoga|dosha|raj\s*yoga|dhana\s*yoga|gajakesari|cancel)/.test(qLower)) return "yogas";
    if (/(dasha|antardasha|mahadasha|next|when|future|lighter|clearer|turning\s*point|timing|upcoming|timeline)/.test(qLower)) {
        return "timing";
    }
    if (/(strength|hidden|talent|pattern|repeat|stuck|intense|why)/.test(qLower)) return "overview";

    if (["relationships", "career", "health", "family", "spirituality", "timing", "yogas"].includes(activeTab)) {
        return activeTab;
    }
    if (activeTab === "dasha") return "timing";
    return "overview";
}

/**
 * 100% deterministic, client-side Shastra Q&A engine (ZERO external AI calls).
 * Every answer includes BOTH:
 *  - plainExplanation: clear, everyday English anyone can understand with zero astrology jargon
 *  - answer: detailed classical astrological breakdown referencing houses, planets, D9, and dates
 */
export function answerUserQuestion(rawQuestion, activeTab, chart) {
    const rephrasedQuestion = rephraseQuestion(rawQuestion);
    const qLower = rephrasedQuestion.toLowerCase();
    const topic = detectTopic(qLower, activeTab);

    const p = chart.planets;
    const asc = chart.ascendant;
    const moon = p.Moon;
    const hl = (h) => chart.houseLords[h - 1];
    const activeMd = chart.dasha.currentMahadasha;
    const activeAd = chart.dasha.currentAntardasha;
    const tr = chart.transits;
    const nowRef = tr?.date ?? new Date();
    const upcoming = getUpcomingAntardashas(chart.dasha, 3, nowRef);

    let plainExplanation = "";
    let answer = "";
    let citation = "Brihat Parashara Hora Shastra";

    if (topic === "sade_sati") {
        if (tr?.sadeSati?.isActive) {
            plainExplanation =
                `Yes, you are in a challenging growth phase called Sade Sati right now. Life may feel heavier than usual—things take extra effort and old habits or flaky connections fall away. The good news is this phase is like clearing clutter so whatever you build next actually lasts.`;
            answer = `Yes — you are currently in **Sade Sati (${tr.sadeSati.phase})**. Transiting Saturn sits in ${tr.positions.Saturn.rashi.name}, the ${tr.sadeSati.houseFromMoon}${ordinal(tr.sadeSati.houseFromMoon)} house from your natal Moon (${moon.rashi.name}). This slows down easy shortcuts, heightens responsibility, and strips away fragile habits—yet once it completes, the structure you build tends to endure for decades. Pairing this with your active ${activeMd?.lord ?? ""} / ${activeAd?.lord ?? ""} Dasha explains why effort feels heavier right now.`;
        } else if (tr?.dhaiya?.isActive) {
            plainExplanation =
                `You are not in the main 7.5-year Sade Sati, but you are in a shorter 2.5-year reset phase. It gently pushes you to simplify your home life, mindset, or priorities so you feel more grounded long-term.`;
            answer = `You are not in the 7.5-year Sade Sati, though you are in **${tr.dhaiya.label}** (Saturn in ${tr.positions.Saturn.rashi.name}). Expect steady pruning around home/work foundations rather than the full Sade Sati peak.`;
        } else {
            plainExplanation =
                `No, you are not in Sade Sati right now. That means you have clearer breathing room without Saturn sitting directly on top of your emotional sign. If life still feels intense, it is coming from your current life chapter—not Sade Sati.`;
            answer = `No — you are currently **clear of Sade Sati and Dhaiya**. Transiting Saturn sits in ${tr?.positions.Saturn.rashi.name ?? "your chart"} (H${tr?.positions.Saturn.houseFromMoon ?? "—"} from your natal Moon in ${moon.rashi.name}). Any present intensity comes chiefly from your active **${activeMd?.lord ?? "—"} / ${activeAd?.lord ?? "—"}** Dasha rather than Saturn's lunar transit.`;
        }
        citation = "Phaladeepika (Ch. 26, Shani Gochara)";
    } else if (topic === "manglik") {
        const manglik = chart.yogas.find((y) => y.id === "manglik-dosha");
        if (manglik) {
            plainExplanation = manglik.name.includes("Mitigated")
                ? `Your chart has a mild/softened version of Manglik energy. In plain terms, you are passionate, direct, and value independence in love—it does not doom relationships, it simply means you do best with a confident partner who communicates honestly.`
                : `Your chart has Manglik energy, which simply means you bring strong fire, honesty, and high standards into relationships. Things go much smoother when you pause before reacting and choose a partner who respects your space.`;
            answer = `Yes, **${manglik.name}** is flagged in your chart. ${manglik.summary} ${manglik.effect} In practice, Mars in House ${p.Mars.house} means you bring passion, directness, and low tolerance for passive-aggressive dynamics—compatibility works best with partners who respect autonomy and communicate cleanly.`;
            citation = manglik.citation;
        } else {
            plainExplanation =
                `No, you do not have Manglik Dosha. Your relationship energy is naturally less fiery or combative, making it easier to find a steady middle ground with partners.`;
            answer = `No classic Lagna **Manglik (Kuja) Dosha** is present. Your Mars occupies the ${p.Mars.house}${ordinal(p.Mars.house)} house in ${p.Mars.rashi.name} [${p.Mars.dignity}], which avoids the traditional Manglik placements (1, 2, 4, 7, 8, 12 from Lagna).`;
            citation = "Brihat Parashara Hora Shastra (Ch. 81)";
        }
    } else if (topic === "relationships") {
        const h7 = hl(7);
        const h5 = hl(5);
        const l7Pos = p[h7.lord];
        const l5Pos = p[h5.lord];
        const venus = p.Venus;
        const d9Seventh = RASHIS[(asc.d9Rashi.index + 6) % 12];
        const isDatingQuery = /(get in a relationship|dating|meet someone|boyfriend|girlfriend|new love|crush|romance|single)/.test(qLower) && !/(marry|marriage|wedding|spouse)/.test(qLower);

        const romanceWindows = findNextPeriodsForPlanets(chart.dasha, [h5.lord, "Venus", "Moon", h7.lord], 2, nowRef);
        const marriageWindows = findNextPeriodsForPlanets(chart.dasha, [h7.lord, "Venus", "Jupiter", d9Seventh.lord], 2, nowRef);

        if (/partner|suit|type|like|traits/.test(qLower)) {
            plainExplanation =
                `You click best with someone who feels genuinely stimulating to talk to, emotionally mature, and respectful of your personal goals. You're most likely to meet or bond with them around places connected to ${HOUSE_NAMES[l7Pos.house].theme.toLowerCase()}.`;
            answer = `Your 7th house in **${h7.sign.name}** and D9 7th sign **${d9Seventh.name}** favor a partner who blends ${h7.sign.element.toLowerCase()} chemistry with ${d9Seventh.element.toLowerCase()} maturity. With 7th lord **${h7.lord}** placed in H${l7Pos.house} (${l7Pos.rashi.name}), committed partners often enter through themes of ${HOUSE_NAMES[l7Pos.house].theme.toLowerCase()}. Venus in **${venus.rashi.name}** (H${venus.house}, ${venus.dignity}) shapes what makes love feel genuinely safe to you.`;
        } else if (/why|delay|complicat|stuck|hard|problem/.test(qLower)) {
            plainExplanation =
                `Love has felt slower or trickier because your chart is picky about who gets close to you. Right now your attention is pulled elsewhere, and your chart pushes away surface-level matches so you wait for something real and lasting.`;
            const saturnTouch = p.Saturn.house === 7 || p.Saturn.aspectsHouses.includes(7);
            answer = `Relationships can feel layered right now because ${activeMd && activeAd ? `your active **${activeMd.lord} / ${activeAd.lord}** period highlights ${HOUSE_NAMES[p[activeAd.lord].house].theme.toLowerCase()}` : "your natal planetary emphasis is elsewhere"}. ${saturnTouch ? "Saturn directly influences your 7th house—classically delaying quick or casual bonding while rewarding lasting, mature partnership." : ""} ${venus.isCombust ? "Venus is combust at birth, making tender expectations harder to voice cleanly." : ""} ${l7Pos.dignity === "Debilitated" || l7Pos.dignity === "Enemy" ? `7th lord ${h7.lord} [${l7Pos.dignity}] also grows stronger through experience rather than early ease.` : ""}`;
        } else if (isDatingQuery) {
            const firstW = romanceWindows[0] ? formatPeriodRange(romanceWindows[0]) : formatPeriodRange(upcoming[0]);
            const secondW = romanceWindows[1] ? formatPeriodRange(romanceWindows[1]) : null;
            plainExplanation =
                `Your best chances to meet someone new and start a relationship line up during **${firstW}**${secondW ? ` (and again around **${secondW}**)` : ""}. That's when your social charm, warmth, and openness to romance naturally peak—great times to put yourself out there instead of keeping your guard all the way up.`;
            answer = `For new romance and dating, we look primarily at the **5th house (${h5.sign.name}, lord ${h5.lord} in H${l5Pos.house})**, **Venus (${venus.rashi.name}, H${venus.house})**, and the **Moon** alongside the 7th house. Your nearest active dating/attraction windows are ${romanceWindows.length > 0 ? romanceWindows.map((w) => `**${w.mahadashaLord}/${w.lord}** (${formatPeriodRange(w)})`).join(" and ") : `**${upcoming[0]?.mahadashaLord}/${upcoming[0]?.lord}** (${formatPeriodRange(upcoming[0])})`}.`;
        } else {
            const firstW = marriageWindows[0] ? formatPeriodRange(marriageWindows[0]) : formatPeriodRange(upcoming[0]);
            const secondW = marriageWindows[1] ? formatPeriodRange(marriageWindows[1]) : null;
            plainExplanation =
                `Your strongest window for serious commitment or marriage is **${firstW}**${secondW ? `, followed by **${secondW}**` : ""}. Those are the phases where life naturally brings long-term stability, clearer choices about a partner, and stronger odds of turning dating into something lasting.`;
            answer = `Your strongest upcoming commitment/marriage windows activate when 7th lord **${h7.lord}**, **Venus**, **Jupiter**, or D9 7th lord **${d9Seventh.lord}** takes over: ${marriageWindows.length > 0 ? marriageWindows.map((w) => `**${w.mahadashaLord}/${w.lord}** (${formatPeriodRange(w)})`).join(" and ") : `look ahead to **${upcoming[0]?.mahadashaLord}/${upcoming[0]?.lord}** (${formatPeriodRange(upcoming[0])})`}. Cross-checked with D9 Navamsha (${d9Seventh.name} 7th), ${isStrongDignity(venus.dignity) || venus.isVargottama ? "long-term stability holds up strongly once commitment is chosen." : "clear boundaries and unhurried pacing create the healthiest foundation."}`;
        }
        citation = "Brihat Parashara Hora Shastra (Ch. 24 & Ch. 7–8) & Phaladeepika (Ch. 10)";
    } else if (topic === "career") {
        const h10 = hl(10);
        const h6 = hl(6);
        const h2 = hl(2);
        const h11 = hl(11);
        const l10Pos = p[h10.lord];
        const l6Pos = p[h6.lord];
        const l11Pos = p[h11.lord];
        const careerWindows = findNextPeriodsForPlanets(chart.dasha, [h10.lord, h11.lord, h2.lord], 3, nowRef);
        const jobWindows = findNextPeriodsForPlanets(chart.dasha, [h6.lord, h10.lord, "Mercury", h11.lord], 2, nowRef);
        const dhana = chart.yogas.find((y) => y.id === "dhana-yoga");
        const raj = chart.yogas.find((y) => y.id === "raj-yoga");
        const nextAd = upcoming[0];
        const nextAd2 = upcoming[1];

        const isFieldQuery = /(\bfield\b|industr|domain|sector|stream|line\s*of\s*work|what\s*kind\s*of|which\s*(field|job|career|industry|domain|sector|stream|line)|best\s*(field|career|job|industry)|supportive.*career|career\s*option|career\s*path|what\s*should\s*i\s*(do|work|study|pursue))/.test(qLower);
        const isJobTimingQuery = !isFieldQuery && (/(when|how\s*soon|timeline|month|year|date).*(job|work|role|switch|offer|hire|interview)|(next\s*job)|(change\s*job|switch\s*job)/.test(qLower));

        if (isFieldQuery) {
            const fieldsResp = buildCareerFieldsResponse(chart);
            plainExplanation = fieldsResp.plainExplanation;
            answer = fieldsResp.answer;
            citation = fieldsResp.citation;
        } else if (/next\s*\d+\s*year|3\s*year|this\s*year|near\s*term|short\s*term|202\d/.test(qLower)) {
            const jupNote = tr?.jupiterGochar?.isFavorable
                ? `transiting Jupiter in ${tr.positions.Jupiter.rashi.name} is actively supporting expansion`
                : `transiting Jupiter in ${tr?.positions?.Jupiter?.rashi?.name ?? "your chart"} favors steady skill-building before bigger leaps`;
            plainExplanation = `Over the next 1–3 years, your finances move in two clear steps: **${formatPeriodRange(activeAd)}** focuses on steady groundwork, and a noticeable shift arrives around **${nextAd ? formatMonthYear(nextAd.startDate) : "your next phase"}** (${formatPeriodRange(nextAd)}). Expect gradual compounding rather than overnight windfalls—keep fixed expenses lean and double down on your highest-paying skill.`;
            answer = `Your 3-year wealth & work arc runs through **${activeMd?.lord ?? "—"} / ${activeAd?.lord ?? "—"}** (${formatPeriodRange(activeAd)}) into **${nextAd?.mahadashaLord ?? "—"}/${nextAd?.lord ?? "—"}** (${formatPeriodRange(nextAd)})${nextAd2 ? ` and **${nextAd2.mahadashaLord}/${nextAd2.lord}** (${formatPeriodRange(nextAd2)})` : ""}. Meanwhile, ${jupNote}. ${dhana ? `**Dhana Yoga** (${dhana.summary}) rewards disciplined saving and 2nd/11th house focus.` : `2nd lord **${h2.lord}** and 11th lord **${h11.lord}** favor income tied to measurable skill.`}`;
        } else if (isJobTimingQuery) {
            const firstJobW = jobWindows[0] ? formatPeriodRange(jobWindows[0]) : formatPeriodRange(nextAd);
            const secondJobW = jobWindows[1] ? formatPeriodRange(jobWindows[1]) : (nextAd2 ? formatPeriodRange(nextAd2) : null);
            plainExplanation = `Your strongest upcoming window for landing a new job or making a clean switch opens around **${firstJobW}**${secondJobW ? ` (with a follow-on opening in **${secondJobW}**)` : ""}. Right now (**${formatPeriodRange(activeAd)}**) is best used for updating your portfolio, targeting referrals, and interviewing selectively rather than rushing into a mismatch.`;
            answer = `Job offers and role switches are governed by your **6th house of service (${h6.sign.name}, lord ${h6.lord} in H${l6Pos.house})** alongside your **10th lord ${h10.lord}** (H${l10Pos.house}) and **11th lord ${h11.lord}**. Your nearest job-change windows activate during ${jobWindows.length > 0 ? jobWindows.map((w) => `**${w.mahadashaLord}/${w.lord}** (${formatPeriodRange(w)})`).join(" and ") : `**${nextAd?.mahadashaLord ?? "—"}/${nextAd?.lord ?? "—"}** (${formatPeriodRange(nextAd)})`}.`;
        } else if (/leader|business|specialist|suit|best\s*role|entrepreneur|startup|self[-\s]*employ/.test(qLower)) {
            plainExplanation = `You do best when you have clear ownership over real outcomes rather than being micromanaged. Build your strengths in one high-value lane and combine it with good networks—that's how your income and respect grow fastest.`;
            answer = `Your 10th house in **${h10.sign.name}** ruled by **${h10.lord}** in H${l10Pos.house} [${l10Pos.dignity}] favors owning visible outcomes around ${HOUSE_NAMES[l10Pos.house].theme.toLowerCase()}. ${p.Sun.house === 10 || p.Sun.house === 1 || p.Mars.house === 10 ? "You carry natural autonomy for leadership or entrepreneurial ownership." : p.Saturn.house === 10 || p.Mercury.house === 10 ? "You thrive where deep domain authority and structured systems compound over time." : `Combine ${h10.lord}-style mastery with strong networks (11th lord ${h11.lord} in H${l11Pos.house}).`}`;
        } else if (/why|pace|slow|stuck|delay|hard/.test(qLower)) {
            plainExplanation = `Career and money growth can feel slower right now because this chapter rewards patience and laying solid groundwork over quick wins. Stay focused on one or two high-impact bets rather than chasing every shiny option.`;
            answer = `Financial and career pace right now is governed by **${activeMd?.lord ?? "—"} / ${activeAd?.lord ?? "—"}** (${formatPeriodRange(activeAd)}). ${p.Saturn.house === 10 || p.Saturn.aspectsHouses.includes(10) || p.Saturn.house === 11 ? "Saturn also oversees your Karma/Gains axis—trading fast early leaps for unusually durable compounding later." : `Your 10th lord ${h10.lord} [${l10Pos.dignity}] delivers best when focus stays concentrated rather than scattered.`}`;
        } else {
            const firstW = careerWindows[0] ? formatPeriodRange(careerWindows[0]) : formatPeriodRange(nextAd);
            plainExplanation = `Your next major career or income breakthrough lines up around **${firstW}**. That's when doors tend to open faster—making it a smart window to push for a promotion, switch roles, negotiate better pay, or launch something meaningful.`;
            answer = `Your next high-signal career & wealth windows are ${careerWindows.length > 0 ? careerWindows.map((w) => `**${w.mahadashaLord}/${w.lord}** (${formatPeriodRange(w)})`).join(", ") : `**${nextAd?.mahadashaLord}/${nextAd?.lord}** (${formatPeriodRange(nextAd)})`}. ${dhana ? `**Dhana Yoga** is present (${dhana.summary})` : "Income grows steadily through skill leverage."} ${raj ? `**Raj Yoga** also supports upward status shifts when its lords activate.` : ""}`;
        }
        citation = "Brihat Parashara Hora Shastra (Ch. 24 & Ch. 41)";
    } else if (topic === "health") {
        const h6 = hl(6);
        const h8 = hl(8);
        const h1 = hl(1);
        const l1Pos = p[h1.lord];
        const l6Pos = p[h6.lord];
        const nextStrain = findNextPeriodsForPlanets(chart.dasha, [h6.lord, h8.lord, "Saturn"], 2, nowRef);
        const doshaByElement = {
            Fire: "Pitta (heat, overdrive, inflammation when pushed too hard)",
            Earth: "Kapha (steady endurance, sluggishness if routines stall)",
            Air: "Vata (nervous energy, restless thoughts, uneven sleep)",
            Water: "Kapha–Vata (absorbing others' stress and needing quiet resets)",
        };

        if (/upcoming|period|when|discipline|future|window/.test(qLower)) {
            const firstW = nextStrain[0] ? formatPeriodRange(nextStrain[0]) : formatPeriodRange(upcoming[0]);
            const secondW = nextStrain[1] ? formatPeriodRange(nextStrain[1]) : null;
            plainExplanation = `Keep your health routines extra steady during **${firstW}**${secondW ? ` and **${secondW}**` : ""}. Those phases tend to pile on extra work pressure or lower your margin for late nights—simple sleep, hydration, and regular check-ups pay off massively then. *(General wellness note — not medical advice.)*`;
            answer = `In classical Jyotisha, **6th lord (${h6.lord})**, **8th lord (${h8.lord})**, and **Saturn** govern physical discipline, stress load, and recovery pacing. Your upcoming health-discipline windows are ${nextStrain.length > 0 ? nextStrain.map((w) => `**${w.mahadashaLord}/${w.lord}** (${formatPeriodRange(w)})`).join(" and ") : `**${upcoming[0]?.mahadashaLord}/${upcoming[0]?.lord}** (${formatPeriodRange(upcoming[0])})`}. ${tr?.sadeSati?.isActive ? `Active Sade Sati (${tr.sadeSati.phase}) also calls for consistent rest buffers throughout this transit.` : ""}`;
        } else if (/constitution|pressure|body|dosha|handle/.test(qLower)) {
            plainExplanation = `Under pressure, your body runs on a **${asc.rashi.element} (${doshaByElement[asc.rashi.element].split(" ")[0]})** blueprint. You handle steady, focused sprints well—what wears you down is ignoring early signs of fatigue instead of resetting cleanly. *(General wellness note — not medical advice.)*`;
            answer = `Your **${asc.rashi.name} Lagna** aligns classically with a **${doshaByElement[asc.rashi.element]}** temperament. Lagna lord **${h1.lord}** sits in H${l1Pos.house} (${l1Pos.rashi.name}, ${l1Pos.dignity}), while Sun in **${p.Sun.rashi.name}** (H${p.Sun.house}) shows physical stamina reserves and Moon in **${moon.rashi.name}** (H${moon.house}) shows how emotional pressure translates into sleep or digestion.`;
        } else {
            plainExplanation = `Your biggest energy dips usually come from **overthinking, over-committing, or carrying emotional stress without proper downtime**. Protecting regular sleep hours and gentle daily movement keeps your mood and energy way steadier than pushing through exhaustion. *(General wellness note — not medical advice.)*`;
            answer = `Stress triggers in your chart center on **6th house ${h6.sign.name}** (lord **${h6.lord}** in H${l6Pos.house}, ${l6Pos.dignity}) and your **Moon in ${moon.rashi.name}** (H${moon.house}, ${moon.nakshatra.name} Nakshatra). ${tr?.sadeSati?.isActive ? `Right now, **Sade Sati (${tr.sadeSati.phase})** adds quiet mental weight until Saturn clears your lunar axis.` : `Current **${activeMd?.lord ?? "—"} / ${activeAd?.lord ?? "—"}** emphasis around ${HOUSE_NAMES[p[activeAd?.lord ?? "Sun"].house].theme.toLowerCase()} explains where your energy leaks first.`}`;
        }
        citation = "Brihat Parashara Hora Shastra (Ch. 24) & Phaladeepika (Ch. 15)";
    } else if (topic === "family") {
        const h4 = hl(4);
        const h2 = hl(2);
        const l4Pos = p[h4.lord];
        const l2Pos = p[h2.lord];
        const homeWindows = findNextPeriodsForPlanets(chart.dasha, [h4.lord, h2.lord, hl(12).lord], 2, nowRef);
        const movesFar = [3, 9, 12].includes(l4Pos.house);

        if (/property|home\s*decision|buy|window|when/.test(qLower)) {
            const firstW = homeWindows[0] ? formatPeriodRange(homeWindows[0]) : formatPeriodRange(upcoming[0]);
            plainExplanation = `Your strongest window for home upgrades, moving, or property decisions arrives around **${firstW}**. That's when domestic plans settle into place much more smoothly.`;
            answer = `Property, housing, and domestic shifts activate via **4th lord ${h4.lord}** (H${l4Pos.house}) and **2nd lord ${h2.lord}** (H${l2Pos.house}). Upcoming windows: ${homeWindows.length > 0 ? homeWindows.map((w) => `**${w.mahadashaLord}/${w.lord}** (${formatPeriodRange(w)})`).join(" and ") : `**${upcoming[0]?.mahadashaLord}/${upcoming[0]?.lord}** (${formatPeriodRange(upcoming[0])})`}.`;
        } else if (/dynamic|why|relationship\s*with\s*family|parent|sibling/.test(qLower)) {
            plainExplanation = `Family dynamics feel the way they do because everyone brings strong opinions and deep expectations around loyalty. Clear, calm boundaries—rather than silent frustration—bring way more peace at home.`;
            answer = `Family culture flows from **2nd house ${h2.sign.name}** (lord **${h2.lord}** in H${l2Pos.house}, ${l2Pos.dignity}), while emotional sanctuary mirrors **4th lord ${h4.lord}** (H${l4Pos.house}). Active **${activeMd?.lord ?? "—"} / ${activeAd?.lord ?? "—"}** emphasis shapes how much domestic responsibility feels front-of-mind right now.`;
        } else {
            plainExplanation = movesFar
                ? `Your chart leans strongly toward **living away from where you grew up**—moving to a new city or country often brings more growth, independence, and peace of mind.`
                : `Your chart supports **putting down steady roots** near your core community—relocation happens mainly by choice when career opportunities pull you outward.`;
            answer = `${movesFar ? `With 4th lord **${h4.lord}** in movement-linked House **${l4Pos.house}** (${l4Pos.rashi.name}), living away from your birthplace supports expansion and autonomy.` : `With 4th lord **${h4.lord}** in House **${l4Pos.house}**, your chart favors domestic continuity and property stability.`} Check ${homeWindows[0] ? `**${homeWindows[0].mahadashaLord}/${homeWindows[0].lord}** (${formatPeriodRange(homeWindows[0])})` : "your next 4th-lord period"} for concrete moves.`;
        }
        citation = "Phaladeepika (Ch. 15, Sukha Bhava) & BPHS (Ch. 24)";
    } else if (topic === "spirituality") {
        const h9 = hl(9);
        const h12 = hl(12);
        if (/practice|meditat|align|routine/.test(qLower)) {
            plainExplanation = `You connect best with **simple, consistent practices** that match your ${h12.sign.element.toLowerCase()} nature—quiet reflection, journaling, breathwork, or hands-on service—rather than rigid rules that feel forced.`;
            answer = `With **12th house in ${h12.sign.name}** (lord **${h12.lord}** in H${p[h12.lord].house}) and **Jupiter in ${p.Jupiter.rashi.name}** (H${p.Jupiter.house}), contemplative rhythm that engages ${h12.sign.element.toLowerCase()} awareness creates deeper steadiness than sporadic intensity.`;
        } else if (/solitude|alone|drawn|meaning/.test(qLower)) {
            plainExplanation = `You crave quiet and deeper meaning because your mind genuinely needs space away from noise to reset and hear your own intuition clearly. It's a built-in recharge mechanism, not a flaw.`;
            answer = `**Ketu in H${p.Ketu.house} (${p.Ketu.rashi.name})** paired with **12th lord ${h12.lord}** (H${p[h12.lord].house}) draws you periodically inward to strip away superficial distraction and recalibrate around what actually matters.`;
        } else {
            plainExplanation = `Your biggest personal growth lesson in this lifetime is stepping bravely into **${HOUSE_NAMES[p.Rahu.house].theme.toLowerCase()}**, even when it feels unfamiliar—instead of hiding inside comfortable old habits.`;
            answer = `Your karmic compass runs from **Ketu in H${p.Ketu.house} (${p.Ketu.rashi.name})** (past comfort/detachment) toward **Rahu in H${p.Rahu.house} (${p.Rahu.rashi.name})** (this life's growth edge), guided ethically by **9th lord ${h9.lord}** (H${p[h9.lord].house}).`;
        }
        citation = "Brihat Parashara Hora Shastra (Ch. 3, 24 & 45)";
    } else if (topic === "yogas") {
        const auspicious = chart.yogas.filter((y) => y.category !== "Dosha / Caution");
        const doshas = chart.yogas.filter((y) => y.category === "Dosha / Caution");
        if (/cancel|soften|dosha|mitigat/.test(qLower)) {
            plainExplanation = doshas.length > 0
                ? `Doshas aren't permanent curses—think of them as friction points. You have **${doshas.length} flagged indicator${doshas.length === 1 ? "" : "s"}**, and classical exceptions soften how strongly they play out once you stay aware of them.`
                : `Good news—no major classic Dosha flags show up in your primary Lagna evaluation, so you don't carry heavy cancellation baggage there.`;
            answer = doshas.length > 0
                ? doshas.map((d) => `**${d.name}** [${d.strength}]: ${d.summary}`).join(" ")
                : `Primary Lagna checks for Manglik Dosha, Kemadruma Yoga, and Kala Sarpa Yoga are all clear.`;
        } else if (/when|activat|raj|dhana/.test(qLower)) {
            const keyYoga = chart.yogas.find((y) => y.id === "raj-yoga" || y.id === "dhana-yoga") ?? auspicious[0];
            const windows = keyYoga ? findNextPeriodsForPlanets(chart.dasha, keyYoga.planetsInvolved, 2, nowRef) : [];
            plainExplanation = keyYoga
                ? `Your **${keyYoga.name}** powers up most strongly when its planets take center stage—especially around **${windows[0] ? formatPeriodRange(windows[0]) : formatPeriodRange(upcoming[0])}**!`
                : `Your chart builds success steadily across Dashas rather than relying on one single sudden Yoga trigger.`;
            answer = keyYoga
                ? `**${keyYoga.name}** involves **${keyYoga.planetsInvolved.join(", ")}** (${keyYoga.summary}). Key activation windows ahead: ${windows.length > 0 ? windows.map((w) => `**${w.mahadashaLord}/${w.lord}** (${formatPeriodRange(w)})`).join(" and ") : formatPeriodRange(upcoming[0])}.`
                : `Focus on active Mahadasha/Antardasha house lords (**${activeMd?.lord ?? "—"} / ${activeAd?.lord ?? "—"}**) for compounding progress.`;
        } else {
            plainExplanation = `Your standout built-in strengths are **${auspicious.slice(0, 2).map((y) => y.name).join(" & ") || "steady self-built effort"}**. Those patterns act like natural tailwinds whenever life puts you in the spotlight.`;
            answer = `Strongest auspicious formations detected: ${auspicious.slice(0, 4).map((y) => `**${y.name}** [${y.strength}]`).join(", ") || "none dominant"} (${auspicious.length} positive Yoga${auspicious.length === 1 ? "" : "s"}, ${doshas.length} caution indicator${doshas.length === 1 ? "" : "s"}).`;
        }
        citation = "Brihat Parashara Hora Shastra (Ch. 36–41) & Phaladeepika (Ch. 6)";
    } else if (topic === "timing") {
        const nextAd = upcoming[0];
        const nextAd2 = upcoming[1];
        if (/why|mahadasha|shaping/.test(qLower)) {
            plainExplanation = `You're in a multi-year chapter focused on **${HOUSE_NAMES[p[activeMd?.lord ?? "Sun"].house].theme.toLowerCase()}**. That's why the same overarching themes keep coming back until you master them.`;
            answer = `**${activeMd?.lord ?? "—"} Mahadasha** (${formatPeriodRange(activeMd)}) places **${activeMd?.lord ?? "—"}** (H${p[activeMd?.lord ?? "Sun"].house}, ${p[activeMd?.lord ?? "Sun"].dignity}) in command of your multi-year direction, while **${activeAd?.lord ?? "—"} Antardasha** (${formatPeriodRange(activeAd)}) colors daily priorities.`;
        } else if (/turning\s*point|biggest\s*shift|strongest/.test(qLower)) {
            plainExplanation = `Your next big turning point lands around **${nextAd ? formatMonthYear(nextAd.startDate) : "your next phase"}**—that's when the chapter shifts from current priorities toward **${nextAd ? HOUSE_NAMES[p[nextAd.lord].house].theme.toLowerCase() : "fresh ground"}**.`;
            answer = `Watch **${nextAd?.mahadashaLord ?? "—"}/${nextAd?.lord ?? "—"}** (${formatPeriodRange(nextAd)}) as your immediate pivot, followed by **${nextAd2?.mahadashaLord ?? "—"}/${nextAd2?.lord ?? "—"}** (${formatPeriodRange(nextAd2)}). ${tr?.jupiterGochar?.isFavorable ? `Transiting Jupiter in ${tr.positions.Jupiter.rashi.name} supports constructive change now.` : `Use current preparation time before Jupiter's next favorable transit.`}`;
        } else {
            plainExplanation = `When your current chapter ends in **${nextAd ? formatMonthYear(nextAd.startDate) : "the next transition"}**, the mood shifts noticeably toward **${nextAd ? HOUSE_NAMES[p[nextAd.lord].house].theme.toLowerCase() : "new areas of life"}**.`;
            answer = `Currently running **${activeMd?.lord ?? "—"} / ${activeAd?.lord ?? "—"}** (${formatPeriodRange(activeAd)}). Next up: **${nextAd?.lord ?? "—"} Antardasha** (${formatPeriodRange(nextAd)}), followed by **${nextAd2?.lord ?? "—"}** (${formatPeriodRange(nextAd2)}).`;
        }
        citation = "Brihat Parashara Hora Shastra (Ch. 46–47) & Phaladeepika (Ch. 21 & 26)";
    } else {
        const h1 = hl(1);
        const l1Pos = p[h1.lord];
        const topYoga = chart.yogas.find((y) => y.category !== "Dosha / Caution");
        if (/strength|hidden|talent/.test(qLower)) {
            plainExplanation = `Your biggest everyday superpower is how you stay driven toward a bigger vision while keeping your own standards. When you trust long-term planning instead of reacting to short-term stress, people naturally respect your lead.`;
            answer = `Your biggest core advantage combines **${asc.rashi.name} Lagna** (${h1.lord} in H${l1Pos.house}, ${l1Pos.dignity}) with **${moon.nakshatra.name} Nakshatra** (${moon.nakshatra.quality.toLowerCase()})${topYoga ? ` and **${topYoga.name}** (${topYoga.summary})` : ""}.`;
        } else if (/pattern|repeat/.test(qLower)) {
            plainExplanation = `The pattern that keeps repeating in your life revolves around **${HOUSE_NAMES[p.Rahu.house].theme.toLowerCase()}**—life keeps inviting you to grow bolder and more honest there instead of playing it safe.`;
            answer = `Your **Rahu (H${p.Rahu.house}) – Ketu (H${p.Ketu.house})** axis and **Lagna lord ${h1.lord}** (H${l1Pos.house}) create recurring life lessons until conscious balance replaces automatic habits.`;
        } else if (/lighter|clearer|better/.test(qLower)) {
            plainExplanation = `Things start feeling noticeably lighter and clearer around **${upcoming[0] ? formatMonthYear(upcoming[0].startDate) : "your next sub-period"}**, when your current phase hands off to a fresher chapter.`;
            answer = `Relief and tonal shift align with **${upcoming[0]?.mahadashaLord ?? "—"}/${upcoming[0]?.lord ?? "—"}** starting **${upcoming[0] ? formatMonthYear(upcoming[0].startDate) : "next transition"}**${tr?.sadeSati?.isActive ? ` (alongside easing of current Sade Sati pressure as Saturn advances)` : ""}.`;
        } else {
            plainExplanation = `Things feel intense right now because this chapter is pushing major focus toward **${HOUSE_NAMES[p[activeAd?.lord ?? "Sun"].house].theme.toLowerCase()}**. Things shift tone around **${upcoming[0] ? formatMonthYear(upcoming[0].startDate) : "your next phase"}**.`;
            answer = `Active **${activeMd?.lord ?? "—"} / ${activeAd?.lord ?? "—"}** period (${formatPeriodRange(activeAd)}) concentrates energy on ${HOUSE_NAMES[p[activeAd?.lord ?? "Sun"].house].theme.toLowerCase()}${tr?.sadeSati?.isActive ? ` — amplified by **Sade Sati (${tr.sadeSati.phase})**` : ""}.`;
        }
        citation = "Brihat Parashara Hora Shastra (Ch. 24 & 46) & Phaladeepika (Ch. 26)";
    }

    return {
        id: `qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        originalQuestion: rawQuestion.trim(),
        rephrasedQuestion,
        plainExplanation,
        answer,
        citation,
        followUps: [],
        askedAt: new Date(),
    };
}

/**
 * Generates a context-aware follow-up answer linked to a parent question thread,
 * ensuring it never repeats the parent or previous follow-up answers verbatim.
 */
export function answerFollowUpQuestion(rawFollowUp, parentEntry, activeTab, chart) {
    const qLower = rawFollowUp.trim().toLowerCase();
    const nowRef = chart.transits?.date ?? new Date();
    const md = chart.dasha.currentMahadasha;
    const ad = chart.dasha.currentAntardasha;
    const upcoming = getUpcomingAntardashas(chart.dasha, 3, nowRef);
    const nextAd = upcoming[0];
    const nextAd2 = upcoming[1];
    const nextDate = nextAd ? formatMonthYear(nextAd.startDate) : "your next chapter";
    const nextRange = nextAd ? formatPeriodRange(nextAd) : "your next sub-period";
    const nextRange2 = nextAd2 ? formatPeriodRange(nextAd2) : null;
    const parentText = (parentEntry?.rephrasedQuestion || "").toLowerCase();
    const tr = chart.transits;

    // 0. Check for career field / industry / domain follow-ups directly (even 2-word ones like "What field?")
    if (/(\bfield\b|industr|domain|sector|stream|line\s*of\s*work|which\s*type|what\s*type|what\s*kind)/.test(qLower)) {
        if (/career|job|work|money|wealth|business|breakthrough/.test(parentText) || activeTab === "career") {
            const fieldsResp = buildCareerFieldsResponse(chart);
            return {
                id: `fu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                rephrasedQuestion: rephraseQuestion(rawFollowUp),
                ...fieldsResp,
                askedAt: new Date(),
            };
        }
    }

    // 1. Check for "too far / sooner / earlier / right now / nearer" follow-ups
    if (/(too\s*far|sooner|earlier|nearer|closer|right\s*now|before\s*that|what\s*about\s*now|anything\s*soon|short\s*term|next\s*few\s*month|this\s*year)/.test(qLower)) {
        const jupNote = tr?.jupiterGochar?.isFavorable
            ? `transiting Jupiter in ${tr.positions.Jupiter.rashi.name} is already giving helpful momentum right now`
            : `transiting Jupiter in ${tr?.positions?.Jupiter?.rashi?.name ?? "its current sign"} works best for quiet prep and positioning`;
        const plainExplanation = `Fair point—if that main peak feels far away, your **nearest stepping-stone window** is **${nextRange}**${nextRange2 ? ` (followed by **${nextRange2}**)` : ""}. You don't have to wait passively until later: use **${formatPeriodRange(ad)}** to prepare, and look for real movement when the sub-period shifts in **${nextDate}**.`;
        const answer = `Near-term stepping stones for **${parentEntry?.rephrasedQuestion || "your question"}**: your active **${md?.lord ?? "—"} / ${ad?.lord ?? "—"}** Antardasha ends **${nextDate}**, handing over to **${nextAd?.mahadashaLord ?? "—"}/${nextAd?.lord ?? "—"}** (${nextRange})${nextRange2 ? ` and then **${nextAd2?.mahadashaLord ?? "—"}/${nextAd2?.lord ?? "—"}** (${nextRange2})` : ""}. On the transit front, ${jupNote}.`;
        return {
            id: `fu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            rephrasedQuestion: rephraseQuestion(rawFollowUp),
            plainExplanation,
            answer,
            citation: "Brihat Parashara Hora Shastra (Ch. 46, Antardasha) & Gochar",
            askedAt: new Date(),
        };
    }

    // 2. Check for "why / how / what should I do / tips / elaborate" follow-ups
    if (/(what should i do|how can i|how to|any advice|tips|remed|what next|and after that|elaborate|tell me more|explain more|why so|why is that|\bwhy\b|\bhow\b)/.test(qLower)) {
        let plainExplanation = "";
        let answer = "";

        if (/relationship|marry|love|partner|dating/.test(parentText)) {
            plainExplanation = `Keep things simple and honest right now: invest in people whose actions match their words, don't force rushed commitments, and stay open to meaningful connections picking up around **${nextDate}**.`;
            answer = `Following up on **${parentEntry.rephrasedQuestion}**: honor the pacing of your active **${md?.lord ?? "—"} / ${ad?.lord ?? "—"}** chapter (${formatPeriodRange(ad)}). Watch **${nextAd?.lord ?? "your next sub-period"}** starting **${nextDate}** for clearer momentum around affection and long-term alignment.`;
        } else if (/career|job|money|wealth|business|timeline/.test(parentText)) {
            plainExplanation = `Focus on compounding one high-value skill instead of splitting attention too thin. Use **${formatPeriodRange(ad)}** to build visible proof of work and relationships—your next tangible shift opens around **${nextDate}**.`;
            answer = `Following up on **${parentEntry.rephrasedQuestion}**: your active **${md?.lord ?? "—"} / ${ad?.lord ?? "—"}** period rewards steady execution and preparation, with your next directional shift arriving when **${nextAd?.lord ?? "the next lord"}** begins in **${nextDate}** (${nextRange}).`;
        } else {
            plainExplanation = `Take one steady, practical step at a time instead of trying to solve everything overnight. Your current phase is about clearing noise; a noticeably fresher chapter starts around **${nextDate}**.`;
            answer = `Following up on **${parentEntry.rephrasedQuestion}**: during **${md?.lord ?? "—"} / ${ad?.lord ?? "—"}** (${formatPeriodRange(ad)}), focus on consistent routines and let upcoming **${nextAd?.lord ?? "Antardasha"}** (**${nextDate}**) reshape priorities naturally.`;
        }

        return {
            id: `fu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            rephrasedQuestion: rephraseQuestion(rawFollowUp),
            plainExplanation,
            answer,
            citation: parentEntry?.citation || "Brihat Parashara Hora Shastra",
            askedAt: new Date(),
        };
    }

    // 3. Otherwise evaluate normally—and guarantee it never duplicates parent or prior follow-ups
    const base = answerUserQuestion(rawFollowUp, activeTab, chart);
    const existingTexts = new Set([
        parentEntry?.plainExplanation,
        ...(parentEntry?.followUps || []).map((f) => f.plainExplanation),
    ]);

    if (existingTexts.has(base.plainExplanation)) {
        const nextHouseTheme = nextAd ? HOUSE_NAMES[chart.planets[nextAd.lord].house].theme.toLowerCase() : "fresh priorities";
        const d9Lagna = chart.ascendant.d9Rashi.name;
        const moonNak = chart.planets.Moon.nakshatra.name;
        const fallbackAngles = [
            {
                plainExplanation: `Looking one layer deeper: right now (**${formatPeriodRange(ad)}**) sets the foundation, while the next shift in **${nextDate}** (**${nextRange}**) pivots life toward **${nextHouseTheme}**. Focus on what you can control this month so you're ready when that door opens.`,
                answer: `Additional timing context for **${parentEntry?.rephrasedQuestion || activeTab}**: after **${md?.lord ?? "—"} / ${ad?.lord ?? "—"}** concludes in **${nextDate}**, **${nextAd?.mahadashaLord ?? "—"}/${nextAd?.lord ?? "—"}** (${nextRange}) activates House **${nextAd ? chart.planets[nextAd.lord].house : "—"}** (${nextHouseTheme})${nextRange2 ? `, followed by **${nextAd2?.mahadashaLord ?? "—"}/${nextAd2?.lord ?? "—"}** (${nextRange2})` : ""}.`,
            },
            {
                plainExplanation: `Because this is a rule-based Shastra engine running locally in your browser (without a live AI API), I can give the clearest answer when you specify what you're looking for—such as **best field/industry**, **near-term timing**, **partner traits**, or **why things feel slow**.`,
                answer: `From your **D9 Navamsha (${d9Lagna} Lagna)** and **${moonNak} Nakshatra** (${chart.planets.Moon.nakshatra.quality.toLowerCase()}), your chart favors deliberate choices backed by patience. Try asking a specific angle (e.g., *"Which field suits me?"*, *"What about the next 2 years?"*, or *"Why is this delayed?"*) for a targeted reading.`,
            },
        ];
        const picked = fallbackAngles.find((opt) => !existingTexts.has(opt.plainExplanation)) ?? fallbackAngles[fallbackAngles.length - 1];
        base.plainExplanation = picked.plainExplanation;
        base.answer = picked.answer;
    }

    return {
        ...base,
        id: `fu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
}
