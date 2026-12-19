import { calculateCoreChart } from "./chartCore.js";
import { analyzeHouseLords } from "../shastra/houseLords.js";
import { detectYogas } from "../shastra/yogas.js";
import { generateLifeDomainReports } from "../shastra/analyzer.js";

/**
 * Full deterministic Vedic chart orchestrator:
 * 1. Computes accurate Sidereal Lahiri positions, Lagna, D1/D9, Dignities, Drishti, Vimshottari Dasha.
 * 2. Evaluates 1st–12th house lords & functional roles.
 * 3. Detects classical Yogas & Doshas with cancellation checks.
 * 4. Synthesizes all 7 Shastra-cited life domain reports.
 */
export function calculateVedicChart(input, referenceDate = new Date()) {
    const core = calculateCoreChart(input, referenceDate);
    const houseLords = analyzeHouseLords(core);
    const yogas = detectYogas(core, houseLords);
    const reports = generateLifeDomainReports(core, houseLords, yogas);

    return {
        ...core,
        houseLords,
        yogas,
        reports,
        generatedAt: new Date(),
    };
}
