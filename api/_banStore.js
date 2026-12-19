import crypto from "crypto";

// In-memory IP blocklist (persists across warm serverless invocations; pair with Firestore account ban)
// Exposed on globalThis so /api/palm and /api/ban-status share state in the same runtime.
function getStore() {
    if (!globalThis.__parasharaBanStore) {
        globalThis.__parasharaBanStore = new Map();
    }
    return globalThis.__parasharaBanStore;
}

export function getClientIp(req) {
    const forwarded = req.headers?.["x-forwarded-for"];
    if (typeof forwarded === "string" && forwarded.trim()) {
        return forwarded.split(",")[0].trim();
    }
    const realIp = req.headers?.["x-real-ip"];
    if (typeof realIp === "string" && realIp.trim()) {
        return realIp.trim();
    }
    return req.socket?.remoteAddress || "unknown";
}

export function hashIp(ip) {
    const salt = process.env.BAN_HASH_SALT || "parashara-safety-v1";
    return crypto.createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export function banClientIp(ip, reason = "NSFW or inappropriate content uploaded") {
    if (!ip || ip === "unknown") return null;
    const key = hashIp(ip);
    const entry = {
        banned: true,
        reason,
        bannedAt: new Date().toISOString(),
    };
    getStore().set(key, entry);
    return { ipHash: key, ...entry };
}

export function checkIpBan(ip) {
    if (!ip || ip === "unknown") return null;
    const key = hashIp(ip);
    return getStore().get(key) || null;
}

/**
 * Optional Firestore REST sync using FIREBASE_PROJECT_ID + FIREBASE_WEB_API_KEY (or server-side Admin key if present)
 * for persisting banned IP hashes across cold starts when configured.
 */
export async function persistBannedIpIfConfigured(ipHash, reason) {
    const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
    if (!projectId || !ipHash) return false;
    try {
        // Attempt Admin/service-account write only when explicitly provided (never fails the request)
        const token = process.env.FIREBASE_REST_ACCESS_TOKEN;
        if (!token) return false;
        const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/bannedIps?documentId=${encodeURIComponent(ipHash)}`;
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                fields: {
                    reason: { stringValue: reason },
                    bannedAt: { stringValue: new Date().toISOString() },
                },
            }),
        });
        return res.ok || res.status === 409;
    } catch {
        return false;
    }
}
