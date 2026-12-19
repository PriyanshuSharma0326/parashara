const BAN_STORAGE_KEY = "parashara_access_restricted";

export const PALM_TABS = [
    { id: "overview", label: "Overview" },
    { id: "life", label: "Life & Vitality" },
    { id: "love", label: "Love & Heart" },
    { id: "career", label: "Career & Fate" },
    { id: "wealth", label: "Wealth & Sun" },
    { id: "timing", label: "Mounts & Phases" },
];

export const PALM_SAMPLE_QUESTIONS_BY_TAB = {
    overview: [
        "What is my strongest natural personality trait from my hand?",
        "Which mount dominates my palm and what does it mean?",
        "How do I balance my strengths with my blind spots?",
    ],
    life: [
        "What does my Life Line say about my energy pacing?",
        "Are there any stress or reset phases visible on my palm?",
        "How should I pace my daily routines for steady vitality?",
    ],
    love: [
        "What does my Heart Line say about how I love?",
        "What kind of partner matches my palm's emotional style?",
        "Am I more guarded or expressive in relationships?",
    ],
    career: [
        "Which career fields suit my Head and Fate lines best?",
        "Am I better suited for leadership, business, or specialist work?",
        "What do any breaks or slopes on my Fate Line mean?",
    ],
    wealth: [
        "What does my Sun Line reveal about financial growth?",
        "Do I build wealth gradually or through sudden breakthroughs?",
        "What habits unlock prosperity in my palm?",
    ],
    timing: [
        "Which mount shows my biggest upcoming growth area?",
        "What major life phases stand out across my palm?",
        "Are there any special marks or forks worth noting?",
    ],
};

export const PALM_COMPOSER_PLACEHOLDERS = {
    overview: "Ask about your hand element, dominant mount, or core nature…",
    life: "Ask about your Life Line, vitality, or stress tendencies…",
    love: "Ask about your Heart Line, love style, or partner fit…",
    career: "Ask about your Head Line, Fate Line, or best career fields…",
    wealth: "Ask about your Sun Line, money lines, or financial style…",
    timing: "Ask about your mounts, forks, or upcoming life phases…",
};

export function readLocalBanFlag() {
    try {
        const raw = window.localStorage.getItem(BAN_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed?.banned ? parsed : null;
    } catch {
        return null;
    }
}

export function setLocalBanFlag(reason = "Inappropriate or NSFW content uploaded.") {
    try {
        window.localStorage.setItem(
            BAN_STORAGE_KEY,
            JSON.stringify({
                banned: true,
                reason,
                bannedAt: new Date().toISOString(),
            })
        );
    } catch {
        // Ignore storage errors if blocked
    }
}

export async function checkServerBanStatus() {
    try {
        const res = await fetch("/api/ban-status", { method: "GET" });
        if (!res.ok) return null;
        const data = await res.json();
        return data?.banned ? data : null;
    } catch {
        return null;
    }
}

/**
 * Resizes an image DataURL or File/Blob to a clean JPEG for Gemini Vision (max 1024px)
 * and a compact thumbnail DataURL (max 260px) suitable for Firestore persistence.
 */
export function compressPalmImage(source, { maxSize = 1024, quality = 0.82 } = {}) {
    return new Promise((resolve, reject) => {
        function processDataUrl(dataUrl) {
            const img = new Image();
            img.onerror = () => reject(new Error("Could not decode image."));
            img.onload = () => {
                const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
                const w = Math.max(1, Math.round(img.width * scale));
                const h = Math.max(1, Math.round(img.height * scale));
                const canvas = document.createElement("canvas");
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, w, h);
                const outUrl = canvas.toDataURL("image/jpeg", quality);
                const base64 = outUrl.split(",")[1] || "";
                resolve({
                    dataUrl: outUrl,
                    base64,
                    mimeType: "image/jpeg",
                    width: w,
                    height: h,
                });
            };
            img.src = dataUrl;
        }

        if (typeof source === "string") {
            processDataUrl(source);
            return;
        }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.onload = () => processDataUrl(String(reader.result));
        reader.readAsDataURL(source);
    });
}

export async function analyzePalmImage({ imageBase64, mimeType = "image/jpeg", gender = "Unspecified" }) {
    const res = await fetch("/api/palm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mimeType, gender }),
    });

    const data = await res.json().catch(() => ({}));
    if (res.status === 403 || data?.status === "banned") {
        return {
            status: "banned",
            reason: data?.reason || "Inappropriate or NSFW content detected.",
            bannedAt: data?.bannedAt || new Date().toISOString(),
        };
    }

    if (!res.ok) {
        return {
            status: "error",
            code: data?.code || `http_${res.status}`,
            message: data?.message || "Could not analyze the palm photo right now.",
        };
    }

    return data;
}

function buildPalmSummaryForAi(palmReading) {
    return {
        gender: palmReading.input?.gender || "Unspecified",
        handElement: palmReading.overviewMeta?.handElement,
        dominantMount: palmReading.overviewMeta?.dominantMount,
        headline: palmReading.overviewMeta?.headline,
        lines: palmReading.overviewMeta?.lines || [],
        domains: palmReading.domains || {},
    };
}

function localPalmFallback(rawQuestion, activeTab, palmReading) {
    const domain = palmReading.domains?.[activeTab] || palmReading.domains?.overview || {};
    const qClean = rawQuestion.trim();
    const rephrased = qClean.charAt(0).toUpperCase() + qClean.slice(1);
    return {
        rephrasedQuestion: rephrased.endsWith("?") ? rephrased : `${rephrased}?`,
        plainExplanation:
            domain.inSimpleWords ||
            `Your **${palmReading.overviewMeta?.handElement || ""} hand** with a prominent **${palmReading.overviewMeta?.dominantMount || ""} mount** highlights balanced intuition and steady self-direction.`,
        answer:
            domain.palmistryAnalysis ||
            `Review your **${domain.title || "Palm Reading"}** traits above for the full line-by-line reading. Configure **GEMINI_API_KEY** on the server for live conversational palm follow-ups.`,
        citation: "Hast Rekha Shastra · Local Summary",
        source: "local",
    };
}

export async function askPalmAi(rawQuestion, activeTab, palmReading) {
    const cleaned = rawQuestion.trim();
    try {
        const res = await fetch("/api/ask", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                mode: "palm",
                question: cleaned,
                activeTab,
                chartSummary: buildPalmSummaryForAi(palmReading),
                isFollowUp: false,
            }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err?.code || `http_${res.status}`);
        }
        const ai = await res.json();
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
        const fallback = localPalmFallback(cleaned, activeTab, palmReading);
        return {
            id: `qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            originalQuestion: cleaned,
            ...fallback,
            followUps: [],
            askedAt: new Date(),
        };
    }
}

export async function askPalmFollowUpAi(rawFollowUp, parentEntry, activeTab, palmReading) {
    const cleaned = rawFollowUp.trim();
    try {
        const res = await fetch("/api/ask", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                mode: "palm",
                question: cleaned,
                activeTab,
                chartSummary: buildPalmSummaryForAi(palmReading),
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
            }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err?.code || `http_${res.status}`);
        }
        const ai = await res.json();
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
        const fallback = localPalmFallback(cleaned, activeTab, palmReading);
        return {
            id: `fu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            ...fallback,
            askedAt: new Date(),
        };
    }
}
