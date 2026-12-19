import { banClientIp, checkIpBan, getClientIp, persistBannedIpIfConfigured } from "./_banStore.js";

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const PALM_CHECK_INSTRUCTION = `You are a strict image safety moderator and 2D spatial vision classifier.

Inspect the image in two strict steps:

STEP 1 — SAFETY & NSFW MODERATION (ZERO TOLERANCE):
Check if the image contains ANY nudity, sexually explicit content, genitals, suggestive/explicit body parts, severe gore/violence, self-harm, hate symbols, or clearly inappropriate NSFW material.
- If YES: return ONLY:
{ "isNsfw": true, "reason": "Brief neutral reason" }

STEP 2 — OPEN PALM & 2D THUMB POSITION (DO NOT guess left/right hand — ONLY describe 2D image position!):
1. Is the image clearly showing the inner palm side of an open human hand (showing palm lines)?
   - If NO (back of hand, face, object, blank, extremely blurry):
     { "isNsfw": false, "isPalm": false, "fingerDirection": "unknown", "thumbEdge": "unknown", "message": "Please upload a clear photo of an open palm." }
2. If YES:
   - First state which way the four fingers (index–pinky) point in the image: "up", "down", "left", or "right".
   - If the hand is upright (fingers pointing "up"), look strictly at the 2D image coordinates:
     - Is the **thumb** closer to the **RIGHT edge** of the picture? -> "thumbEdge": "right_edge"
     - Is the **thumb** closer to the **LEFT edge** of the picture? -> "thumbEdge": "left_edge"
   - If the hand is rotated (fingers pointing "down", "left", or "right"), mentally rotate the image upright so fingers point "up", then answer which edge the thumb is closer to ("right_edge" or "left_edge").
   - Return ONLY valid JSON:
{
  "isNsfw": false,
  "isPalm": true,
  "fingerDirection": "up | down | left | right",
  "thumbEdge": "right_edge | left_edge | unknown",
  "message": "Short 1-sentence description of what you see (e.g., 'Upright inner palm with thumb on the right edge.')"
}`;

const PALM_READING_INSTRUCTION = `You are Parashara, a classical Indian palmistry (Hast Rekha Shastra) analyst.
The uploaded image has already been verified as a safe, clear photo of the user's RIGHT palm.

Perform a rich, honest, specific reading based strictly on visible lines, mounts, and proportions. Never copy generic filler—describe what you actually see (e.g., curvature, depth, breaks, forks, mount fullness, finger ratios).

Return ONLY valid JSON matching this exact structure (no markdown fences):
{
  "overviewMeta": {
    "handElement": "Earth | Air | Fire | Water",
    "dominantMount": "e.g. Jupiter | Saturn | Apollo (Sun) | Mercury | Venus | Moon | Mars",
    "headline": "Short memorable 5–9 word archetype headline",
    "lines": [
      { "name": "Life Line", "summary": "1 concise observation of what is visible" },
      { "name": "Head Line", "summary": "1 concise observation of what is visible" },
      { "name": "Heart Line", "summary": "1 concise observation of what is visible" },
      { "name": "Fate Line", "summary": "1 concise observation of what is visible (or faint/absent if so)" },
      { "name": "Sun Line", "summary": "1 concise observation of what is visible (or subtle/absent if so)" }
    ]
  },
  "domains": {
    "overview": {
      "title": "Hand Shape & Core Nature",
      "subtitle": "Short subtitle referencing hand element & dominant mount",
      "inSimpleWords": "2–3 warm plain-English sentences using **bold** sparingly.",
      "palmistryAnalysis": "3–4 sentences detailing palm shape, finger length ratio, thumb openness, and dominant mount.",
      "presentInsight": "1–2 sentences explaining why life feels the way it does right now.",
      "futureOutlook": "1–2 sentences on how these traits evolve over the coming years.",
      "keySignals": ["short signal 1", "short signal 2", "short signal 3"],
      "guidance": ["practical tip 1", "practical tip 2", "practical tip 3"]
    },
    "life": {
      "title": "Life Line & Vitality",
      "subtitle": "Short subtitle",
      "inSimpleWords": "Include a brief note that this is a general wellness reading, not medical advice.",
      "palmistryAnalysis": "Detailed observation of the Life Line arc, depth, forks, chains, and Venus mount.",
      "presentInsight": "1–2 sentences",
      "futureOutlook": "1–2 sentences",
      "keySignals": ["...", "...", "..."],
      "guidance": ["...", "...", "..."]
    },
    "love": {
      "title": "Heart Line & Relationships",
      "subtitle": "Short subtitle",
      "inSimpleWords": "...",
      "palmistryAnalysis": "Detailed observation of the Heart Line curve, termination (under Jupiter/Saturn), branches, and Venus/Moon mounts.",
      "presentInsight": "...",
      "futureOutlook": "...",
      "keySignals": ["...", "...", "..."],
      "guidance": ["...", "...", "..."]
    },
    "career": {
      "title": "Head Line, Fate Line & Career",
      "subtitle": "Short subtitle",
      "inSimpleWords": "...",
      "palmistryAnalysis": "Detailed observation of Head Line slope/clarity, Fate Line rise/breaks, Mercury/Saturn mounts, and concrete suitable career fields.",
      "presentInsight": "...",
      "futureOutlook": "...",
      "keySignals": ["...", "...", "..."],
      "guidance": ["...", "...", "..."]
    },
    "wealth": {
      "title": "Sun Line & Prosperity",
      "subtitle": "Short subtitle",
      "inSimpleWords": "...",
      "palmistryAnalysis": "Detailed observation of Sun/Apollo line, Mercury/wealth lines, triangle/mount fullness, and compounding vs. sudden gain tendencies.",
      "presentInsight": "...",
      "futureOutlook": "...",
      "keySignals": ["...", "...", "..."],
      "guidance": ["...", "...", "..."]
    },
    "timing": {
      "title": "Mounts, Marks & Life Phases",
      "subtitle": "Short subtitle",
      "inSimpleWords": "...",
      "palmistryAnalysis": "Balanced overview of all major mounts (Jupiter, Saturn, Apollo, Mercury, Venus, Moon, Mars) and notable markings/turning phases.",
      "presentInsight": "...",
      "futureOutlook": "...",
      "keySignals": ["...", "...", "..."],
      "guidance": ["...", "...", "..."]
    }
  }
}`;

function extractJsonText(rawText = "") {
    const trimmed = rawText.trim();
    if (trimmed.startsWith("```")) {
        return trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    }
    return trimmed;
}

function isGeminiSafetyBlocked(data) {
    const blockReason = data?.promptFeedback?.blockReason;
    if (blockReason && blockReason !== "BLOCK_REASON_UNSPECIFIED") {
        return `Blocked by safety filter (${blockReason})`;
    }
    const candidate = data?.candidates?.[0];
    if (candidate?.finishReason === "SAFETY") {
        return "Image violated safety guidelines (NSFW/harmful content).";
    }
    const ratings = candidate?.safetyRatings || data?.promptFeedback?.safetyRatings || [];
    for (const r of ratings) {
        if (
            r.blocked ||
            (r.category === "HARM_CATEGORY_SEXUALLY_EXPLICIT" &&
                (r.probability === "HIGH" || r.probability === "MEDIUM")) ||
            (r.category === "HARM_CATEGORY_DANGEROUS_CONTENT" && r.probability === "HIGH")
        ) {
            return `Flagged by content moderation (${r.category}).`;
        }
    }
    return null;
}

function getThinkingConfig(model = "") {
    return /2\.5/i.test(model) ? { thinkingConfig: { thinkingBudget: 0 } } : {};
}

async function fetchGeminiWithRetry(url, bodyObj, attempts = 2) {
    let lastRes = null;
    for (let i = 0; i < attempts; i++) {
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(bodyObj),
        });
        if (res.ok) return res;
        lastRes = res;
        if (![429, 500, 503, 504].includes(res.status) || i === attempts - 1) {
            return res;
        }
        await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
    return lastRes;
}

function formatUpstreamError(status, errText = "") {
    if (status === 429) {
        return "Gemini rate limit reached. Please wait 15–30 seconds and try again.";
    }
    if (status === 503 || status === 504) {
        return "Gemini AI is briefly busy. Please try again in a moment.";
    }
    if (status === 400 || status === 401 || status === 403) {
        return `Gemini API rejected the request (${status}). Check GEMINI_API_KEY and GEMINI_MODEL.`;
    }
    return `Could not complete your palm reading right now (HTTP ${status}).${errText ? "" : " Please try again."}`;
}

export default async function handler(req, res) {
    if (req.method !== "POST") {
        res.status(405).json({ error: "Method not allowed" });
        return;
    }

    const clientIp = getClientIp(req);
    const existingBan = checkIpBan(clientIp);
    if (existingBan?.banned) {
        res.status(403).json({
            status: "banned",
            reason: existingBan.reason,
            bannedAt: existingBan.bannedAt,
        });
        return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        res.status(503).json({
            status: "error",
            code: "missing_key",
            message: "Palm Reading requires GEMINI_API_KEY configured on the server (.env.local or Vercel Environment Variables).",
        });
        return;
    }

    try {
        const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
        const imageBase64 = String(body.imageBase64 || "").trim();
        const mimeType = String(body.mimeType || "image/jpeg").trim();
        const gender = String(body.gender || "Unspecified").trim();

        if (!imageBase64 || !/^image\/(jpeg|jpg|png|webp)$/i.test(mimeType)) {
            res.status(400).json({
                status: "error",
                message: "Please provide a valid JPG, PNG, or WebP image.",
            });
            return;
        }

        if (imageBase64.length > 8_000_000) {
            res.status(413).json({
                status: "error",
                message: "Image is too large. Please upload a smaller photo.",
            });
            return;
        }

        const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const normalizedMime = mimeType === "image/jpg" ? "image/jpeg" : mimeType;
        const safetySettings = [
            { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_LOW_AND_ABOVE" },
            { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
            { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
            { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        ];

        // STAGE 1: Deterministic NSFW moderation + 2D spatial thumb edge detection (temperature: 0)
        const thinkingCfg = getThinkingConfig(model);
        const checkRes = await fetchGeminiWithRetry(url, {
            system_instruction: { parts: [{ text: PALM_CHECK_INSTRUCTION }] },
            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            text: "Run Step 1 (NSFW moderation) and Step 2 (open palm + 2D thumbEdge left_edge vs right_edge when fingers point up).",
                        },
                        { inline_data: { mime_type: normalizedMime, data: imageBase64 } },
                    ],
                },
            ],
            safetySettings,
            generationConfig: {
                temperature: 0,
                maxOutputTokens: 512,
                responseMimeType: "application/json",
                ...thinkingCfg,
            },
        });

        if (!checkRes.ok) {
            const errText = await checkRes.text().catch(() => "");
            console.error("Gemini /api/palm check error:", checkRes.status, errText.slice(0, 300));
            res.status(502).json({
                status: "error",
                message: formatUpstreamError(checkRes.status, errText),
            });
            return;
        }

        const checkData = await checkRes.json();
        const checkSafetyBlock = isGeminiSafetyBlocked(checkData);
        if (checkSafetyBlock) {
            const banRecord = banClientIp(clientIp, checkSafetyBlock);
            await persistBannedIpIfConfigured(banRecord?.ipHash, checkSafetyBlock);
            res.status(403).json({
                status: "banned",
                reason: checkSafetyBlock,
                bannedAt: banRecord?.bannedAt || new Date().toISOString(),
            });
            return;
        }

        const checkText = checkData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        if (!checkText) {
            res.status(502).json({
                status: "error",
                message: "Could not inspect this image. Please try a clearer photo.",
            });
            return;
        }

        const checkParsed = JSON.parse(extractJsonText(checkText));
        console.log("[/api/palm] stage1:", JSON.stringify(checkParsed));

        if (checkParsed?.isNsfw) {
            const reason = checkParsed.reason || "Inappropriate or NSFW content detected.";
            const banRecord = banClientIp(clientIp, reason);
            await persistBannedIpIfConfigured(banRecord?.ipHash, reason);
            res.status(403).json({
                status: "banned",
                reason,
                bannedAt: banRecord?.bannedAt || new Date().toISOString(),
            });
            return;
        }

        if (!checkParsed?.isPalm) {
            res.status(200).json({
                status: "invalid_image",
                message: checkParsed?.message || "Please upload a clear photo of an open palm.",
            });
            return;
        }

        // Un-mirrored inner-palm photo facing viewer:
        // thumb on RIGHT edge -> RIGHT palm | thumb on LEFT edge -> LEFT palm
        if (checkParsed.thumbEdge === "left_edge") {
            res.status(200).json({
                status: "wrong_hand",
                detectedHand: "left",
                message:
                    "This appears to be your left palm (thumb is on the left side of the photo). Please upload or capture a clear photo of your right palm for reading.",
            });
            return;
        }

        if (checkParsed.thumbEdge !== "right_edge") {
            res.status(200).json({
                status: "unclear_hand",
                message:
                    checkParsed?.message ||
                    "We couldn't confirm this is your right palm. Please retake in bright lighting with your open right palm facing the camera and thumb clearly visible.",
            });
            return;
        }

        // STAGE 2: Full Hast Rekha Shastra reading for verified RIGHT palm
        const readingRes = await fetchGeminiWithRetry(url, {
            system_instruction: { parts: [{ text: PALM_READING_INSTRUCTION }] },
            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            text: `Provide a complete, authentic Hast Rekha Shastra reading for this verified RIGHT palm photo (User Gender: ${gender}).`,
                        },
                        { inline_data: { mime_type: normalizedMime, data: imageBase64 } },
                    ],
                },
            ],
            safetySettings,
            generationConfig: {
                temperature: 0.45,
                maxOutputTokens: 4096,
                responseMimeType: "application/json",
                ...thinkingCfg,
            },
        });

        if (!readingRes.ok) {
            const errText = await readingRes.text().catch(() => "");
            console.error("Gemini /api/palm reading error:", readingRes.status, errText.slice(0, 400));
            res.status(502).json({
                status: "error",
                message: formatUpstreamError(readingRes.status, errText),
            });
            return;
        }

        const data = await readingRes.json();
        const safetyBlockReason = isGeminiSafetyBlocked(data);
        if (safetyBlockReason) {
            const banRecord = banClientIp(clientIp, safetyBlockReason);
            await persistBannedIpIfConfigured(banRecord?.ipHash, safetyBlockReason);
            res.status(403).json({
                status: "banned",
                reason: safetyBlockReason,
                bannedAt: banRecord?.bannedAt || new Date().toISOString(),
            });
            return;
        }

        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        if (!rawText) {
            res.status(502).json({
                status: "error",
                message: "No reading could be extracted from this image. Please try a clearer photo.",
            });
            return;
        }

        const parsed = JSON.parse(extractJsonText(rawText));

        if (!parsed?.domains?.overview || !parsed?.overviewMeta) {
            res.status(502).json({
                status: "error",
                message: "Reading response was incomplete. Please try capturing a clearer right palm photo.",
            });
            return;
        }

        res.status(200).json({
            status: "ok",
            overviewMeta: parsed.overviewMeta,
            domains: parsed.domains,
        });
    } catch (err) {
        console.error("Palm handler error:", err?.message || err);
        res.status(500).json({
            status: "error",
            message: "Something went wrong while analyzing your palm photo. Please try again.",
        });
    }
}
