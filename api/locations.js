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
        if (POK_PATTERN.test(name)) name = "POK";
        if (POK_PATTERN.test(region)) region = "POK";
        if (!country || /pakistan/i.test(country)) country = "India";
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
        const loc = normalizeLocationFields(
            props.name || props.city || props.county || props.state || "Unknown",
            props.state || props.county || "",
            props.country || ""
        );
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

export default async function handler(req, res) {
    if (req.method !== "GET") {
        res.status(405).json({ error: "Method not allowed" });
        return;
    }

    const urlObj = new URL(req.url || "/", "http://localhost");
    const q = (req.query?.q ?? urlObj.searchParams.get("q") ?? "").trim();

    if (q.length < 2) {
        res.status(200).json({ results: [] });
        return;
    }

    try {
        const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=20&language=en&format=json`;
        const phUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&lang=en&osm_tag=place`;

        const [omRes, phRes] = await Promise.allSettled([
            fetch(omUrl, { headers: { "User-Agent": "Parashara-Astro/1.0" } }),
            fetch(phUrl, { headers: { "User-Agent": "Parashara-Astro/1.0" } }),
        ]);

        let omList = [];
        if (omRes.status === "fulfilled" && omRes.value.ok) {
            const omData = await omRes.value.json();
            omList = normalizeOpenMeteoResults(omData);
        }

        let phList = [];
        if (phRes.status === "fulfilled" && phRes.value.ok) {
            const phData = await phRes.value.json();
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

        res.status(200).json({ results: combined.slice(0, 8) });
    } catch (err) {
        console.error("/api/locations error:", err?.message || err);
        res.status(502).json({ results: [], error: "Location lookup failed" });
    }
}
