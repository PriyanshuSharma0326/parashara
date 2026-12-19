/**
 * Converts a local birth date and time in a specific IANA timezone to an accurate UTC Date,
 * properly respecting historical DST and regional timezone offsets via Intl.DateTimeFormat.
 */

export function formatUtcOffset(offsetMinutes) {
    const sign = offsetMinutes >= 0 ? "+" : "-";
    const abs = Math.abs(Math.round(offsetMinutes));
    const hh = String(Math.floor(abs / 60)).padStart(2, "0");
    const mm = String(abs % 60).padStart(2, "0");
    return `UTC${sign}${hh}:${mm}`;
}

function getOffsetMinutesAtInstant(utcMs, timeZone) {
    const date = new Date(utcMs);
    const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone,
        calendar: "gregory",
        numberingSystem: "latn",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
    });

    const parts = formatter.formatToParts(date);
    const map = {};
    for (const part of parts) {
        if (part.type !== "literal") {
            map[part.type] = Number(part.value);
        }
    }

    const localAsUtc = Date.UTC(
        map.year,
        (map.month ?? 1) - 1,
        map.day ?? 1,
        map.hour ?? 0,
        map.minute ?? 0,
        map.second ?? 0
    );

    return Math.round((localAsUtc - utcMs) / 60000);
}

function parseManualOffset(tz) {
    const cleaned = tz.trim().toUpperCase().replace(/^UTC/, "").replace(/^GMT/, "");
    if (cleaned === "" || cleaned === "Z") return 0;
    const match = cleaned.match(/^([+-])(\d{1,2})(?::?(\d{2}))?$/);
    if (!match) return null;
    const sign = match[1] === "-" ? -1 : 1;
    const hours = Number(match[2]);
    const minutes = Number(match[3] ?? 0);
    if (hours > 14 || minutes > 59) return null;
    return sign * (hours * 60 + minutes);
}

export function isValidTimezone(tz) {
    if (parseManualOffset(tz) !== null) return true;
    try {
        Intl.DateTimeFormat("en-US", { timeZone: tz });
        return true;
    } catch {
        return false;
    }
}

export function localDateTimeToUtc(dateStr, timeStr, timeZone) {
    const dateMatch = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!dateMatch) {
        throw new Error(`Invalid date format "${dateStr}". Expected YYYY-MM-DD.`);
    }
    const timeMatch = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!timeMatch) {
        throw new Error(`Invalid time format "${timeStr}". Expected HH:MM.`);
    }

    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const day = Number(dateMatch[3]);
    const hour = Number(timeMatch[1]);
    const minute = Number(timeMatch[2]);
    const second = Number(timeMatch[3] ?? 0);

    const naiveUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);

    const manualOffset = parseManualOffset(timeZone);
    if (manualOffset !== null) {
        const utcDate = new Date(naiveUtcMs - manualOffset * 60000);
        return {
            utcDate,
            offsetMinutes: manualOffset,
            offsetFormatted: formatUtcOffset(manualOffset),
        };
    }

    const firstGuessOffset = getOffsetMinutesAtInstant(naiveUtcMs, timeZone);
    let candidateUtcMs = naiveUtcMs - firstGuessOffset * 60000;
    const refinedOffset = getOffsetMinutesAtInstant(candidateUtcMs, timeZone);
    if (refinedOffset !== firstGuessOffset) {
        candidateUtcMs = naiveUtcMs - refinedOffset * 60000;
    }

    const finalOffset = getOffsetMinutesAtInstant(candidateUtcMs, timeZone);
    return {
        utcDate: new Date(candidateUtcMs),
        offsetMinutes: finalOffset,
        offsetFormatted: formatUtcOffset(finalOffset),
    };
}
