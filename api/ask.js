import { checkIpBan, getClientIp } from "./_banStore.js";

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const PALM_QA_INSTRUCTION = `You are Parashara, an expert Indian palmistry (Hast Rekha Shastra) analyst.

Rules:
1. Base EVERY answer strictly on the provided right-palm analysis JSON (lines, mounts, hand element, and domain observations). Never invent birth-chart planetary placements unless explicitly present.
2. Directly answer the user's ACTUAL question—including short follow-ups (like "What field?", "Tell me more about my Fate line", "Why?"). Never repeat a previous answer in the thread.
3. For health/life-line questions, keep it to general wellness pacing and briefly note this is not medical advice.
4. Return ONLY valid JSON matching this exact schema (no markdown fences, no extra text):
{
  "rephrasedQuestion": "Clean, grammatically correct version of the user's question ending with ?",
  "plainExplanation": "2–4 sentences in warm, clear, everyday English with ZERO jargon. Use **bold** sparingly for key takeaways.",
  "answer": "3–5 sentences referencing the exact palm lines, mounts, and visible traits from the JSON. Use **bold** for key features.",
  "citation": "Concise classical palmistry reference (e.g., Hast Rekha Shastra · Samudrika Shastra)"
}`;

const SYSTEM_INSTRUCTION = `You are Parashara, an expert Vedic astrologer (Jyotisha) grounded strictly in classical texts (Brihat Parashara Hora Shastra, Phaladeepika, Brihat Jataka, Jataka Parijata).

Rules:
1. Base EVERY answer strictly on the exact computed Vedic chart summary JSON provided below. NEVER invent planetary placements, signs, houses, yogas, or dasha dates that are not in the JSON.
2. Directly answer the user's ACTUAL question—including short follow-ups (like "What field?", "But that's too far?", "Why?", "What about 2027?"). Never dodge the question or repeat the previous answer.
3. For health questions, keep it to general wellness pacing and always include a brief note that this is not medical advice.
4. Return ONLY valid JSON matching this exact schema (no markdown fences, no extra text):
{
  "rephrasedQuestion": "Clean, grammatically correct version of the user's question ending with ?",
  "plainExplanation": "2–4 sentences in warm, clear, everyday English with ZERO astrology jargon. Use **bold** sparingly for key dates/takeaways.",
  "answer": "3–5 sentences giving the exact classical astrological reasoning citing specific Rashis, Houses, Lords, Dignities, D9 Navamsha, Yogas, active/upcoming Dasha dates, and Gochar transits from the JSON. Use **bold** for key placements/dates.",
  "citation": "Concise classical text reference (e.g., Brihat Parashara Hora Shastra, Ch. 24)"
}`;

function extractJsonText(rawText = "") {
    const trimmed = rawText.trim();
    if (trimmed.startsWith("```")) {
        return trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    }
    return trimmed;
}

export function buildGeminiRequestBody({
    question,
    activeTab,
    chartSummary,
    parentEntry = null,
    isFollowUp = false,
    mode = "birth",
}) {
    const isPalm = mode === "palm";
    const contextLines = [
        `Active Section Tab: ${activeTab}`,
        isPalm ? `Computed Right Palm Reading Summary (JSON):` : `Computed Vedic Chart Summary (JSON):`,
        JSON.stringify(chartSummary, null, 2),
    ];

    if (isFollowUp && parentEntry) {
        const priorThread = [
            `Parent Question: ${parentEntry.rephrasedQuestion}`,
            `Parent Plain Answer: ${parentEntry.plainExplanation}`,
            isPalm
                ? `Parent Palmistry Breakdown: ${parentEntry.answer}`
                : `Parent Astrological Breakdown: ${parentEntry.answer}`,
        ];
        const priorFollowUps = (parentEntry.followUps || []).filter((f) => !f.isLoading && f.plainExplanation);
        if (priorFollowUps.length > 0) {
            priorThread.push("Earlier Follow-ups in this thread:");
            priorFollowUps.forEach((f, i) => {
                priorThread.push(`  ${i + 1}. Q: ${f.rephrasedQuestion}`);
                priorThread.push(`     A: ${f.plainExplanation}`);
            });
        }
        contextLines.push("\nConversation Thread (do NOT repeat these answers; answer the new follow-up directly):");
        contextLines.push(priorThread.join("\n"));
        contextLines.push(`\nNew Follow-up Question: ${question}`);
    } else {
        contextLines.push(`\nUser Question: ${question}`);
    }

    return {
        system_instruction: {
            parts: [{ text: isPalm ? PALM_QA_INSTRUCTION : SYSTEM_INSTRUCTION }],
        },
        contents: [
            {
                role: "user",
                parts: [{ text: contextLines.join("\n") }],
            },
        ],
        generationConfig: {
            temperature: 0.55,
            maxOutputTokens: 1200,
            responseMimeType: "application/json",
            ...(/2\.5/i.test(process.env.GEMINI_MODEL || DEFAULT_MODEL)
                ? { thinkingConfig: { thinkingBudget: 0 } }
                : {}),
        },
    };
}

export async function callGeminiApi(payload, apiKey, model = DEFAULT_MODEL) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = buildGeminiRequestBody(payload);

    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const errText = await response.text().catch(() => "");
        throw new Error(`Gemini API ${response.status}: ${errText.slice(0, 240)}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(extractJsonText(rawText));

    if (!parsed?.plainExplanation || !parsed?.answer) {
        throw new Error("Incomplete Gemini JSON response");
    }

    return {
        rephrasedQuestion: parsed.rephrasedQuestion || payload.question,
        plainExplanation: parsed.plainExplanation,
        answer: parsed.answer,
        citation: parsed.citation || "Brihat Parashara Hora Shastra",
        source: "gemini",
    };
}

export default async function handler(req, res) {
    if (req.method !== "POST") {
        res.status(405).json({ error: "Method not allowed" });
        return;
    }

    const ipBan = checkIpBan(getClientIp(req));
    if (ipBan?.banned) {
        res.status(403).json({
            error: "Access permanently restricted.",
            code: "banned",
            reason: ipBan.reason,
        });
        return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        res.status(503).json({
            error: "GEMINI_API_KEY is not configured on the server.",
            code: "missing_key",
        });
        return;
    }

    try {
        const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
        const question = String(body.question || "").trim();
        if (!question || question.length > 600) {
            res.status(400).json({ error: "Question must be between 1 and 600 characters." });
            return;
        }
        if (!body.chartSummary || typeof body.chartSummary !== "object") {
            res.status(400).json({ error: "Missing chartSummary." });
            return;
        }

        const result = await callGeminiApi(
            {
                question,
                activeTab: String(body.activeTab || "overview"),
                chartSummary: body.chartSummary,
                parentEntry: body.parentEntry || null,
                isFollowUp: Boolean(body.isFollowUp),
                mode: body.mode === "palm" ? "palm" : "birth",
            },
            apiKey,
            process.env.GEMINI_MODEL || DEFAULT_MODEL
        );

        res.status(200).json(result);
    } catch (err) {
        console.error("Gemini /api/ask error:", err?.message || err);
        res.status(502).json({
            error: "Could not reach Gemini AI right now.",
            code: "upstream_error",
        });
    }
}
