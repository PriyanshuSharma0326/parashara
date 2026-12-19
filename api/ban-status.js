import { checkIpBan, getClientIp } from "./_banStore.js";

export default async function handler(req, res) {
    if (req.method !== "GET") {
        res.status(405).json({ error: "Method not allowed" });
        return;
    }

    const ip = getClientIp(req);
    const entry = checkIpBan(ip);
    if (entry?.banned) {
        res.status(200).json({
            banned: true,
            reason: entry.reason || "Access restricted due to policy violation.",
            bannedAt: entry.bannedAt,
        });
        return;
    }

    res.status(200).json({ banned: false });
}
