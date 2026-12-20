import { searchCities } from "@/constants/cities";

/**
 * Global location lookup using free, key-less open-source APIs:
 * 1. Primary: Open-Meteo Geocoding API (returns exact lat, lng, and IANA timezone)
 * 2. Fallback: Photon by Komoot / OpenStreetMap (handles states/regions like "New Jersey", districts, villages)
 * 3. Instant local offline fallback when offline or if network fails.
 *
 * Privacy note: Only the text typed in the search box is sent for geocoding —
 * NEVER name, birth date, birth time, or generated chart data.
 */

const EXCLUDED_FEATURE_CODES = new Set([
    "HPT", "AIRP", "AIRF", "AIRB", "AIRH", "RSTN", "BLDG", "MFG", "EST",
    "PRK", "RESW", "RSV", "WLL", "FRM", "RNCH", "HTL", "REST", "SCH",
]);

const POK_PATTERN = /\bazad\s+(?:jammu\s+(?:and|&)\s+)?kashmir\b/i;

function normalizeLocationFields(rawName = "", rawRegion = "", rawCountry = "") {
    let name = rawName;
    let region = rawRegion;
    let country = rawCountry;

    if (POK_PATTERN.test(name) || POK_PATTERN.test(region)) {
        if (POK_PATTERN.test(name)) {
            name = "POK";
        }
        if (POK_PATTERN.test(region)) {
            region = "POK";
        }
        if (!country || /pakistan/i.test(country)) {
            country = "India";
        }
    }

    const parts = [name, region && region !== name ? region : null, country].filter(Boolean);
    return {
        name,
        region,
        country,
        displayLabel: parts.join(", "),
    };
}

function normalizeOpenMeteoResults(data) {
    if (!data?.results?.length) return [];
    const filtered = data.results.filter(
        (item) =>
            !EXCLUDED_FEATURE_CODES.has(item.feature_code) &&
            !/heliport|helistop|helispot|airport|wildlife|authority|turnpike|building/i.test(item.name || "")
    );
    const ranked = filtered.sort((a, b) => {
        const score = (x) => {
            const fc = x.feature_code || "";
            if (fc === "PPLC") return 100;
            if (fc === "PPLA" || fc === "PPLA2" || fc === "ADM1") return 85;
            if (fc.startsWith("PPL")) return 70;
            if (fc.startsWith("ADM")) return 60;
            return 30;
        };
        const sDiff = score(b) - score(a);
        if (sDiff !== 0) return sDiff;
        return (b.population || 0) - (a.population || 0);
    });
    return ranked.slice(0, 8).map((item) => {
        const loc = normalizeLocationFields(
            item.name,
            item.admin1 || item.feature_code || "",
            item.country || ""
        );
        return {
            id: `om-${item.id}`,
            name: loc.name,
            region: loc.region,
            country: loc.country,
            displayLabel: loc.displayLabel,
            lat: Number(item.latitude),
            lng: Number(item.longitude),
            timezone: item.timezone || "",
            source: "Open-Meteo",
        };
    });
}

function normalizePhotonResults(data) {
    if (!data?.features?.length) return [];
    return data.features.map((f, idx) => {
        const props = f.properties || {};
        const [lng, lat] = f.geometry?.coordinates || [0, 0];
        const rawName = props.name || props.city || props.county || props.state || "Unknown";
        const rawRegion = props.state || props.county || "";
        const rawCountry = props.country || "";
        const loc = normalizeLocationFields(rawName, rawRegion, rawCountry);
        return {
            id: `ph-${props.osm_id || idx}`,
            name: loc.name,
            region: loc.region,
            country: loc.country,
            displayLabel: loc.displayLabel,
            lat: Number(lat),
            lng: Number(lng),
            timezone: "",
            source: "OpenStreetMap",
        };
    });
}

export async function resolveTimezoneForCoordinates(lat, lng) {
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}&timezone=auto&forecast_days=1`;
        const res = await fetch(url);
        if (res.ok) {
            const data = await res.json();
            if (data?.timezone) return data.timezone;
        }
    } catch {
        // Fallback below
    }
    const approxHours = Math.round(lng / 15);
    const sign = approxHours >= 0 ? "+" : "-";
    return `${sign}${String(Math.abs(approxHours)).padStart(2, "0")}:00`;
}

export async function searchLocationsOnline(query, signal) {
    const q = query.trim();
    const offlineMatches = searchCities(q, 6).map((c) => ({
        ...c,
        displayLabel: `${c.name}, ${c.region}, ${c.country}`,
        source: "Offline",
    }));

    if (q.length < 2) {
        return { results: offlineMatches, mode: "offline" };
    }

    // 1. Try same-origin /api/locations proxy first (bypasses browser Shields/CORS in production)
    try {
        const proxyRes = await fetch(`/api/locations?q=${encodeURIComponent(q)}`, { signal });
        if (proxyRes.ok) {
            const proxyData = await proxyRes.json();
            if (Array.isArray(proxyData?.results) && proxyData.results.length > 0) {
                return { results: proxyData.results, mode: "online" };
            }
        }
    } catch (err) {
        if (err?.name === "AbortError") throw err;
    }

    // 2. Direct client-side fallback
    try {
        const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=20&language=en&format=json`;
        const omRes = await fetch(omUrl, { signal });
        let omList = [];
        if (omRes.ok) {
            const omData = await omRes.json();
            omList = normalizeOpenMeteoResults(omData);
        }

        // Also query Photon for clean state/region/city matches (e.g. "New Jersey")
        const hasExactMajorMatch = omList.some(
            (r) => r.name.toLowerCase() === q.toLowerCase() && r.region === r.name
        );
        if (omList.length >= 3 && hasExactMajorMatch) {
            return { results: omList, mode: "online" };
        }

        const phUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&lang=en&osm_tag=place`;
        const phRes = await fetch(phUrl, { signal });
        let phList = [];
        if (phRes.ok) {
            const phData = await phRes.json();
            phList = normalizePhotonResults(phData);
        }

        const combined = [];
        const seen = new Set();
        for (const item of [...phList, ...omList]) {
            const key = `${item.name.toLowerCase()}|${item.country.toLowerCase()}|${item.lat.toFixed(1)}`;
            if (!seen.has(key)) {
                seen.add(key);
                combined.push(item);
            }
        }
        if (combined.length > 0) {
            return { results: combined.slice(0, 8), mode: "online" };
        }
    } catch (err) {
        if (err?.name === "AbortError") throw err;
    }

    return { results: offlineMatches, mode: "offline" };
}
