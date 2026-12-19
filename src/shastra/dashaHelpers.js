export function formatMonthYear(date) {
    if (!date) return "—";
    return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function getFlatAntardashas(dasha) {
    const list = [];
    for (const md of dasha.mahadashas) {
        for (const ad of md.antardashas) {
            list.push(ad);
        }
    }
    return list;
}

export function getUpcomingAntardashas(dasha, count = 4, referenceDate = new Date()) {
    const refMs = referenceDate.getTime();
    return getFlatAntardashas(dasha)
        .filter((ad) => ad.startDate.getTime() > refMs)
        .slice(0, count);
}

export function findNextPeriodsForPlanets(dasha, targetPlanets, maxCount = 3, referenceDate = new Date()) {
    const refMs = referenceDate.getTime();
    const targetSet = new Set(targetPlanets);
    return getFlatAntardashas(dasha)
        .filter(
            (ad) =>
                ad.endDate.getTime() > refMs &&
                (targetSet.has(ad.lord) || targetSet.has(ad.mahadashaLord))
        )
        .slice(0, maxCount);
}

export function formatPeriodRange(period) {
    if (!period) return "—";
    return `${formatMonthYear(period.startDate)} – ${formatMonthYear(period.endDate)}`;
}
