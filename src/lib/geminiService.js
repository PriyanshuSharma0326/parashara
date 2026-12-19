import { answerUserQuestion, answerFollowUpQuestion } from "@/shastra/qaEngine";
import { formatPeriodRange, getUpcomingAntardashas } from "@/shastra/dashaHelpers";

/**
 * Builds a compact, privacy-conscious summary of the deterministic Vedic chart
 * for Gemini AI (omits the user's name and birth city).
 */
export function buildChartSummaryForAi(chart) {
    const asc = chart.ascendant;
    const moon = chart.planets.Moon;
    const nowRef = chart.transits?.date ?? new Date();
    const activeMd = chart.dasha.currentMahadasha;
    const activeAd = chart.dasha.currentAntardasha;
    const upcoming = getUpcomingAntardashas(chart.dasha, 6, nowRef);

    const planets = {};
    for (const [id, pl] of Object.entries(chart.planets)) {
        planets[id] = {
            sign: pl.rashi.name,
            degree: pl.dms.shortFormatted,
            house: pl.house,
            nakshatra: `${pl.nakshatra.name} (P${pl.pada})`,
            dignity: pl.dignity,
            d9Sign: pl.d9Rashi?.name,
            d9House: pl.d9House,
            retrograde: Boolean(pl.isRetrograde),
            combust: Boolean(pl.isCombust),
            vargottama: Boolean(pl.isVargottama),
            aspectsHouses: pl.aspectsHouses || [],
        };
    }

    const houseLords = chart.houseLords.map((hl) => ({
        house: hl.house,
        sign: hl.sign.name,
        lord: hl.lord,
        lordPlacedInHouse: hl.placedInHouse,
        lordPlacedInSign: hl.placedInSign?.name,
        lordDignity: hl.dignity,
        occupants: hl.occupants || [],
        aspectedBy: hl.aspectedBy || [],
        functionalRole: hl.functionalRole,
    }));

    const yogas = chart.yogas.map((y) => ({
        name: y.name,
        category: y.category,
        strength: y.strength,
        planets: y.planetsInvolved,
        summary: y.summary,
    }));

    return {
        todayDate: nowRef.toISOString().slice(0, 10),
        gender: chart.input?.gender || "Unspecified",
        birthTimeKnown: chart.input?.birthTimeKnown !== false,
        nodeMode: chart.nodeMode || "mean",
        lagna: {
            sign: asc.rashi.name,
            degree: asc.dms.shortFormatted,
            element: asc.rashi.element,
            nakshatra: `${asc.nakshatra.name} (P${asc.pada})`,
            d9Sign: asc.d9Rashi.name,
        },
        moon: {
            sign: moon.rashi.name,
            nakshatra: `${moon.nakshatra.name} (P${moon.pada})`,
            nakshatraQuality: moon.nakshatra.quality,
        },
        planets,
        houseLords,
        yogas,
        activeDasha: {
            mahadasha: activeMd ? `${activeMd.lord} (${formatPeriodRange(activeMd)})` : null,
            antardasha: activeAd ? `${activeAd.lord} (${formatPeriodRange(activeAd)})` : null,
        },
        upcomingAntardashas: upcoming.map((u) => ({
            period: `${u.mahadashaLord} / ${u.lord}`,
            dates: formatPeriodRange(u),
        })),
        transits: chart.transits
            ? {
                  saturnIn: chart.transits.positions?.Saturn?.rashi?.name,
                  saturnHouseFromMoon: chart.transits.positions?.Saturn?.houseFromMoon,
                  jupiterIn: chart.transits.positions?.Jupiter?.rashi?.name,
                  jupiterFavorable: Boolean(chart.transits.jupiterGochar?.isFavorable),
                  sadeSatiActive: Boolean(chart.transits.sadeSati?.isActive),
                  sadeSatiPhase: chart.transits.sadeSati?.phase || null,
                  dhaiyaActive: Boolean(chart.transits.dhaiya?.isActive),
                  dhaiyaLabel: chart.transits.dhaiya?.label || null,
              }
            : null,
    };
}

async function requestGeminiEndpoint(payload) {
    const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.code || `http_${res.status}`);
    }
    return res.json();
}

export async function askShastraAi(rawQuestion, activeTab, chart) {
    const cleaned = rawQuestion.trim();
    try {
        const ai = await requestGeminiEndpoint({
            question: cleaned,
            activeTab,
            chartSummary: buildChartSummaryForAi(chart),
            isFollowUp: false,
        });
        return {
            id: `qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            originalQuestion: cleaned,
            rephrasedQuestion: ai.rephrasedQuestion,
            plainExplanation: ai.plainExplanation,
            answer: ai.answer,
            citation: ai.citation,
            source: "gemini",
            followUps: [],
            askedAt: new Date(),
        };
    } catch {
        // Automatic fallback to local deterministic Shastra engine when offline or unconfigured
        const local = answerUserQuestion(cleaned, activeTab, chart);
        return { ...local, source: "local" };
    }
}

export async function askShastraFollowUpAi(rawFollowUp, parentEntry, activeTab, chart) {
    const cleaned = rawFollowUp.trim();
    try {
        const ai = await requestGeminiEndpoint({
            question: cleaned,
            activeTab,
            chartSummary: buildChartSummaryForAi(chart),
            parentEntry: parentEntry
                ? {
                      rephrasedQuestion: parentEntry.rephrasedQuestion,
                      plainExplanation: parentEntry.plainExplanation,
                      answer: parentEntry.answer,
                      followUps: (parentEntry.followUps || [])
                          .filter((f) => !f.isLoading)
                          .map((f) => ({
                              rephrasedQuestion: f.rephrasedQuestion,
                              plainExplanation: f.plainExplanation,
                          })),
                  }
                : null,
            isFollowUp: true,
        });
        return {
            id: `fu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            rephrasedQuestion: ai.rephrasedQuestion,
            plainExplanation: ai.plainExplanation,
            answer: ai.answer,
            citation: ai.citation,
            source: "gemini",
            askedAt: new Date(),
        };
    } catch {
        const local = answerFollowUpQuestion(cleaned, parentEntry, activeTab, chart);
        return { ...local, source: "local" };
    }
}
