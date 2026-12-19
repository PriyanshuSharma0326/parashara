export function formatDateLong(date) {
    if (!date) return "—";
    return date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export function formatDateMonthYear(date) {
    if (!date) return "—";
    return date.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
    });
}

export function formatTime12Hour(time24) {
    if (!time24) return "—";
    const [hStr, mStr] = time24.split(":");
    const h = Number(hStr);
    const m = Number(mStr);
    if (Number.isNaN(h) || Number.isNaN(m)) return time24;
    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

export function dignityBadgeClasses(dignity, printMode = false) {
    if (printMode) {
        if (dignity === "Exalted" || dignity === "Moolatrikona" || dignity === "Own Sign") {
            return "border-[#7A5B22] bg-[#FAF4E4] text-[#5C4315]";
        }
        if (dignity === "Debilitated" || dignity === "Great Enemy" || dignity === "Enemy") {
            return "border-[#8C3B34] bg-[#FDF1F0] text-[#6E2620]";
        }
        return "border-[#C5C7CE] bg-[#F5F5F7] text-[#353740]";
    }

    switch (dignity) {
        case "Exalted":
            return "border-[#C9A45C]/60 bg-[#C9A45C]/15 text-[#F2D591]";
        case "Moolatrikona":
        case "Own Sign":
            return "border-[#5FA683]/50 bg-[#5FA683]/12 text-[#88D1AC]";
        case "Great Friend":
        case "Friend":
            return "border-[#6F95BF]/45 bg-[#6F95BF]/10 text-[#A1C1E5]";
        case "Enemy":
        case "Great Enemy":
            return "border-[#C9855C]/45 bg-[#C9855C]/10 text-[#E5B08F]";
        case "Debilitated":
            return "border-[#C95C5C]/55 bg-[#C95C5C]/12 text-[#EC9797]";
        default:
            return "border-[#383E4F] bg-[#1C202B] text-[#B8BDC9]";
    }
}

export function ordinal(n) {
    const mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 13) return "th";
    switch (n % 10) {
        case 1:
            return "st";
        case 2:
            return "nd";
        case 3:
            return "rd";
        default:
            return "th";
    }
}
