import { dignityBadgeClasses } from "@/lib/formatters";

export default function PlanetaryTable({ chart, printMode = false }) {
    const asc = chart.ascendant;

    return (
        <div
            className={`overflow-x-auto rounded-xl border ${
                printMode
                    ? "border-[#D2D4DC] bg-white rounded-md"
                    : "border-[#252935] bg-[#12141B]"
            }`}
        >
            <table className={`w-full text-left border-collapse ${printMode ? "text-[7.7pt]" : "text-xs sm:text-[13px]"}`}>
                <thead>
                    <tr
                        className={
                            printMode
                                ? "bg-[#F4EFE3] text-[#3F3116] border-b border-[#CDB98D]"
                                : "bg-[#171A23] text-[#C9A45C] border-b border-[#252935]"
                        }
                    >
                        <th className={`${printMode ? "px-2 py-1.5" : "px-3 py-2.5"} font-semibold tracking-wide`}>Graha</th>
                        <th className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} font-semibold tracking-wide`}>Rashi</th>
                        <th className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} font-semibold tracking-wide`}>Degree (DMS)</th>
                        <th className={`${printMode ? "px-1.5 py-1.5 text-center" : "px-2 py-2.5 text-center"} font-semibold tracking-wide`}>H</th>
                        <th className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} font-semibold tracking-wide`}>Nakshatra (Pada)</th>
                        <th className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} font-semibold tracking-wide`}>Dignity</th>
                        <th className={`${printMode ? "px-1.5 py-1.5" : "px-2 py-2.5"} font-semibold tracking-wide`}>D9</th>
                        <th className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} font-semibold tracking-wide`}>Drishti</th>
                        <th className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} font-semibold tracking-wide`}>Status</th>
                    </tr>
                </thead>
                <tbody className={printMode ? "divide-y divide-[#E4E6EC]" : "divide-y divide-[#1E222E]"}>
                    {/* Ascendant row */}
                    <tr className={printMode ? "bg-[#FCFBF8]" : "bg-[#C9A45C]/6"}>
                        <td className={`${printMode ? "px-2 py-1.5" : "px-3 py-2.5"} font-semibold whitespace-nowrap`}>
                            <span className={printMode ? "text-[#7A5B22]" : "text-[#F2D591]"}>As</span>{" "}
                            <span className={printMode ? "text-[#141418]" : "text-[#EFECE6]"}>Lagna</span>
                        </td>
                        <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} whitespace-nowrap ${printMode ? "text-[#1C1E26]" : "text-[#E6E3DC]"}`}>
                            {asc.rashi.name}
                        </td>
                        <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} font-mono tabular-nums whitespace-nowrap ${printMode ? "text-[#2A2D38]" : "text-[#D4D7E0]"}`}>
                            {asc.dms.formatted}
                        </td>
                        <td className={`${printMode ? "px-1.5 py-1.5" : "px-2 py-2.5"} text-center font-mono ${printMode ? "text-[#7A5B22]" : "text-[#C9A45C]"}`}>
                            H1
                        </td>
                        <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} whitespace-nowrap ${printMode ? "text-[#2A2D38]" : "text-[#D4D7E0]"}`}>
                            {asc.nakshatra.name} <span className={printMode ? "text-[#6B6E7A]" : "text-[#8B91A1]"}>(P{asc.pada})</span>
                        </td>
                        <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} whitespace-nowrap ${printMode ? "text-[#6B6E7A]" : "text-[#8B91A1]"}`}>
                            Ascendant
                        </td>
                        <td className={`${printMode ? "px-1.5 py-1.5" : "px-2 py-2.5"} whitespace-nowrap ${printMode ? "text-[#2A2D38]" : "text-[#D4D7E0]"}`}>
                            {asc.d9Rashi.short}
                        </td>
                        <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} ${printMode ? "text-[#7A7E8A]" : "text-[#6D7382]"}`}>—</td>
                        <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} whitespace-nowrap`}>
                            {asc.rashi.index === asc.d9Rashi.index ? (
                                <span
                                    className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                                        printMode
                                            ? "border-[#7A5B22] bg-[#FAF4E4] text-[#5C4315]"
                                            : "border-[#C9A45C]/45 bg-[#C9A45C]/12 text-[#E6CB8E]"
                                    }`}
                                >
                                    Vargottama
                                </span>
                            ) : (
                                <span className={printMode ? "text-[#7A7E8A]" : "text-[#6D7382]"}>—</span>
                            )}
                        </td>
                    </tr>

                    {/* 9 Grahas */}
                    {chart.planetList.map((p) => {
                        const badges = [];
                        if (p.isRetrograde && p.id !== "Rahu" && p.id !== "Ketu") {
                            badges.push({ label: "Retro", cls: printMode ? "border-[#4A5E82] bg-[#EFF3F9] text-[#2B3D5E]" : "border-[#7FA2D6]/45 bg-[#7FA2D6]/12 text-[#A7C4ED]" });
                        }
                        if (p.id === "Rahu" || p.id === "Ketu") {
                            badges.push({ label: "Node (R)", cls: printMode ? "border-[#6B5A8C] bg-[#F4F1FA] text-[#4C3D6B]" : "border-[#A594D6]/40 bg-[#A594D6]/10 text-[#C4B7EB]" });
                        }
                        if (p.isCombust) {
                            badges.push({ label: "Combust", cls: printMode ? "border-[#9C5427] bg-[#FDF3EC] text-[#7A3B14]" : "border-[#E08A54]/50 bg-[#E08A54]/12 text-[#F0B086]" });
                        }
                        if (p.isVargottama) {
                            badges.push({ label: "Vargottama", cls: printMode ? "border-[#7A5B22] bg-[#FAF4E4] text-[#5C4315]" : "border-[#C9A45C]/45 bg-[#C9A45C]/12 text-[#E6CB8E]" });
                        }

                        return (
                            <tr
                                key={p.id}
                                className={printMode ? "" : "transition-colors hover:bg-[#191D28]"}
                            >
                                <td className={`${printMode ? "px-2 py-1.5" : "px-3 py-2.5"} font-medium whitespace-nowrap`}>
                                    <span
                                        className="mr-1.5 inline-block w-3.5 text-center"
                                        style={{ color: printMode ? "#3B3E4A" : `var(--planet-${p.id.toLowerCase()})` }}
                                    >
                                        {p.symbol}
                                    </span>
                                    <span className={printMode ? "text-[#141418]" : "text-[#EFECE6]"}>{p.id}</span>
                                </td>
                                <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} whitespace-nowrap ${printMode ? "text-[#1C1E26]" : "text-[#E6E3DC]"}`}>
                                    {p.rashi.name}
                                </td>
                                <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} font-mono tabular-nums whitespace-nowrap ${printMode ? "text-[#2A2D38]" : "text-[#D4D7E0]"}`}>
                                    {p.dms.formatted}
                                </td>
                                <td className={`${printMode ? "px-1.5 py-1.5" : "px-2 py-2.5"} text-center font-mono ${printMode ? "text-[#1C1E26]" : "text-[#E6E3DC]"}`}>
                                    H{p.house}
                                </td>
                                <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} whitespace-nowrap ${printMode ? "text-[#2A2D38]" : "text-[#D4D7E0]"}`}>
                                    {p.nakshatra.name}{" "}
                                    <span className={printMode ? "text-[#6B6E7A]" : "text-[#8B91A1]"}>(P{p.pada})</span>
                                </td>
                                <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} whitespace-nowrap`}>
                                    <span
                                        className={`inline-block rounded border px-1.5 py-0.5 font-medium ${
                                            printMode ? "text-[6.9pt]" : "text-[11px]"
                                        } ${dignityBadgeClasses(p.dignity, printMode)}`}
                                    >
                                        {p.dignity}
                                    </span>
                                </td>
                                <td className={`${printMode ? "px-1.5 py-1.5" : "px-2 py-2.5"} whitespace-nowrap font-mono ${printMode ? "text-[#2A2D38]" : "text-[#D4D7E0]"}`}>
                                    {p.d9Rashi.short} <span className={printMode ? "text-[#6B6E7A]" : "text-[#8B91A1]"}>H{p.d9House}</span>
                                </td>
                                <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} font-mono whitespace-nowrap ${printMode ? "text-[#3B3E4A]" : "text-[#B8BDC9]"}`}>
                                    {p.aspectsHouses.join(", ")}
                                </td>
                                <td className={`${printMode ? "px-2 py-1.5" : "px-2.5 py-2.5"} whitespace-nowrap`}>
                                    <div className="flex flex-wrap gap-1">
                                        {badges.length > 0 ? (
                                            badges.map((b) => (
                                                <span
                                                    key={b.label}
                                                    className={`inline-block rounded border px-1.5 py-0.5 font-medium ${
                                                        printMode ? "text-[6.6pt]" : "text-[10px]"
                                                    } ${b.cls}`}
                                                >
                                                    {b.label}
                                                </span>
                                            ))
                                        ) : (
                                            <span className={printMode ? "text-[#7A7E8A]" : "text-[#6D7382]"}>Direct</span>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
