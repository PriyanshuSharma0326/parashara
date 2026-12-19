import { doc, getDoc, setDoc } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";

/**
 * Firestore persistence layer for authenticated users ONLY.
 * Guest mode bypasses Firestore completely and holds state strictly in React memory.
 */

export function sanitizeQaForFirestore(qaByTab = {}) {
    const cleaned = {};
    for (const [tabId, list] of Object.entries(qaByTab)) {
        cleaned[tabId] = (list || [])
            .filter((item) => !item.isLoading)
            .map((item) => ({
                id: item.id,
                originalQuestion: item.originalQuestion || "",
                rephrasedQuestion: item.rephrasedQuestion || "",
                plainExplanation: item.plainExplanation || "",
                answer: item.answer || "",
                citation: item.citation || "",
                source: item.source || "local",
                askedAt:
                    item.askedAt instanceof Date
                        ? item.askedAt.toISOString()
                        : item.askedAt || new Date().toISOString(),
                followUps: (item.followUps || [])
                    .filter((f) => !f.isLoading)
                    .map((f) => ({
                        id: f.id,
                        rephrasedQuestion: f.rephrasedQuestion || "",
                        plainExplanation: f.plainExplanation || "",
                        answer: f.answer || "",
                        citation: f.citation || "",
                        source: f.source || "local",
                        askedAt:
                            f.askedAt instanceof Date
                                ? f.askedAt.toISOString()
                                : f.askedAt || new Date().toISOString(),
                    })),
            }));
    }
    return cleaned;
}

function sanitizeSavedCharts(charts = []) {
    return charts.map((c) => {
        if (c.type === "palm") {
            return {
                id: c.id,
                type: "palm",
                input: c.input || {},
                thumbnailDataUrl: c.thumbnailDataUrl || "",
                overviewMeta: c.overviewMeta || {},
                domains: c.domains || {},
                qaByTab: sanitizeQaForFirestore(c.qaByTab || {}),
                createdAt: c.createdAt || new Date().toISOString(),
                updatedAt: c.updatedAt || new Date().toISOString(),
            };
        }
        return {
            id: c.id,
            type: "birth",
            input: c.input,
            lagnaName: c.lagnaName || "",
            moonName: c.moonName || "",
            nakshatraName: c.nakshatraName || "",
            qaByTab: sanitizeQaForFirestore(c.qaByTab || {}),
            createdAt: c.createdAt || new Date().toISOString(),
            updatedAt: c.updatedAt || new Date().toISOString(),
        };
    });
}

export async function loadUserWorkspace(uid) {
    if (!isFirebaseConfigured || !db || !uid) return null;
    try {
        const ref = doc(db, "users", uid);
        const snap = await getDoc(ref);
        if (!snap.exists()) return null;
        return snap.data();
    } catch (err) {
        console.warn("Could not load Firestore workspace:", err);
        return null;
    }
}

export async function saveUserWorkspace(uid, patch) {
    if (!isFirebaseConfigured || !db || !uid) return false;
    try {
        const ref = doc(db, "users", uid);
        const payload = {
            ...patch,
            updatedAt: new Date().toISOString(),
        };
        if (patch.qaByTab) {
            payload.qaByTab = sanitizeQaForFirestore(patch.qaByTab);
        }
        if (patch.savedCharts) {
            payload.savedCharts = sanitizeSavedCharts(patch.savedCharts);
        }
        await setDoc(ref, payload, { merge: true });
        return true;
    } catch (err) {
        console.warn("Could not save Firestore workspace:", err);
        return false;
    }
}
