import { useState } from "react";
import { ChevronDown, ChevronRight, Clock } from "lucide-react";
import { PLANET_META } from "@/constants/constants";
import { formatDateLong, formatDateMonthYear } from "@/lib/formatters";
import SectionTitle from "@/components/SectionTitle";

export default function DashaTimeline({ dasha }) {
    const defaultOpenLord = dasha.currentMahadasha?.lord ?? dasha.mahadashas[0]?.lord;
    const [expandedLord, setExpandedLord] = useState(defaultOpenLord);

    return (
        <div className="space-y-6">
            <SectionTitle
                index={8}
                title="Vimshottari Dasha Timeline"
                subtitle={`Seeded from Moon in ${dasha.birthNakshatra.name} (${dasha.birthMoonDegreeInNakshatra.toFixed(2)}° elapsed) · Starting Lord: ${dasha.startingLord} (${dasha.balanceYearsAtBirth.toFixed(2)} yrs balance at birth)`}
            />

            {/* Active Period Callout */}
            {dasha.currentMahadasha && (
                <div className="dasha-active-banner rounded-xl border p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C9A45C]/45 bg-[#C9A45C]/15 text-[#F2D591]">
                                <Clock className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div>
                                <p className="font-mono text-[10px] uppercase tracking-widest text-[#C9A45C]">
                                    Currently Active Period
                                </p>
                                <p className="font-serif text-xl sm:text-2xl font-semibold text-[#EFECE6]">
                                    {dasha.currentMahadasha.lord} Mahadasha
                                    {dasha.currentAntardasha && (
                                        <span className="text-[#E6CB8E]">
                                            {" "}
                                            / {dasha.currentAntardasha.lord} Antardasha
                                        </span>
                                    )}
                                </p>
                            </div>
                        </div>
                        <div className="font-mono text-xs text-[#C6C9D2] tabular-nums text-left sm:text-right">
                            <p>
                                MD: {formatDateMonthYear(dasha.currentMahadasha.startDate)} –{" "}
                                {formatDateMonthYear(dasha.currentMahadasha.endDate)}
                            </p>
                            {dasha.currentAntardasha && (
                                <p className="text-[#E6CB8E]">
                                    AD: {formatDateLong(dasha.currentAntardasha.startDate)} –{" "}
                                    {formatDateLong(dasha.currentAntardasha.endDate)}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Full 120-Year Visual Bar */}
            <div className="rounded-xl border border-[#252935] bg-[#12141B] p-4">
                <p className="mb-2.5 font-mono text-[10px] uppercase tracking-widest text-[#8B91A1]">
                    120-Year Mahadasha Progression
                </p>
                <div className="flex w-full overflow-hidden rounded-lg border border-[#252935]">
                    {dasha.mahadashas.map((md) => {
                        const pct = Math.max(4, (md.durationYears / 120) * 100);
                        const meta = PLANET_META[md.lord];
                        const isSelected = expandedLord === md.lord;
                        return (
                            <button
                                key={md.lord}
                                type="button"
                                onClick={() => setExpandedLord(md.lord)}
                                style={{ width: `${pct}%` }}
                                className={`relative px-1 py-2.5 text-center transition-colors border-r border-[#0B0C10]/60 last:border-r-0 cursor-pointer ${
                                    md.isActive
                                        ? "bg-[#C9A45C]/30 text-[#F7E5BA]"
                                        : isSelected
                                            ? "bg-[#242838] text-[#EFECE6]"
                                            : "bg-[#171A24] text-[#9BA0AD] hover:bg-[#1E222E]"
                                }`}
                                title={`${md.lord} (${formatDateMonthYear(md.startDate)} – ${formatDateMonthYear(md.endDate)})`}
                            >
                                <span
                                    className={`block font-mono text-[10px] font-semibold leading-none ${md.isActive ? "text-[#F2D591]" : ""}`}
                                    style={
                                        md.isActive
                                            ? undefined
                                            : { color: `var(--planet-${md.lord.toLowerCase()})` }
                                    }
                                >
                                    {meta.short}
                                </span>
                                <span className="mt-1 hidden sm:block font-mono text-[9px] text-[#8C92A3] leading-none tabular-nums">
                                    {md.startDate.getFullYear()}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Expandable Mahadasha / Antardasha Accordion */}
            <div className="space-y-2.5">
                {dasha.mahadashas.map((md) => {
                    const isOpen = expandedLord === md.lord;
                    const meta = PLANET_META[md.lord];
                    return (
                        <div
                            key={md.lord}
                            className={`overflow-hidden rounded-xl border transition-colors ${
                                md.isActive
                                    ? "border-[#C9A45C]/50 bg-[#151720]"
                                    : "border-[#252935] bg-[#12141B]"
                            }`}
                        >
                            <button
                                type="button"
                                onClick={() => setExpandedLord(isOpen ? null : md.lord)}
                                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#181B25] cursor-pointer"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    {isOpen ? (
                                        <ChevronDown className="h-4 w-4 shrink-0 text-[#C9A45C]" />
                                    ) : (
                                        <ChevronRight className="h-4 w-4 shrink-0 text-[#6D7382]" />
                                    )}
                                    <span
                                        className="text-base"
                                        style={{ color: `var(--planet-${md.lord.toLowerCase()})` }}
                                    >
                                        {meta.symbol}
                                    </span>
                                    <span className="font-serif text-lg font-semibold text-[#EFECE6]">
                                        {md.lord} Mahadasha
                                    </span>
                                    {md.isActive && (
                                        <span className="rounded-full border border-[#C9A45C]/55 bg-[#C9A45C]/18 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#F2D591]">
                                            Active
                                        </span>
                                    )}
                                    {md.isBirthDasha && (
                                        <span className="hidden sm:inline rounded-full border border-[#383E4F] bg-[#1A1E28] px-2 py-0.5 font-mono text-[10px] text-[#9BA0AD]">
                                            Birth Balance
                                        </span>
                                    )}
                                </div>
                                <div className="shrink-0 text-right font-mono text-xs text-[#9BA0AD] tabular-nums">
                                    <span>
                                        {formatDateMonthYear(md.startDate)} – {formatDateMonthYear(md.endDate)}
                                    </span>
                                    <span className="ml-2 hidden md:inline text-[#6D7382]">
                                        ({md.durationYears.toFixed(1)} yrs)
                                    </span>
                                </div>
                            </button>

                            {isOpen && (
                                <div className="border-t border-[#222633] bg-[#0E1016] px-4 py-3">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                        {md.antardashas.map((ad) => {
                                            const adMeta = PLANET_META[ad.lord];
                                            return (
                                                <div
                                                    key={`${md.lord}-${ad.lord}`}
                                                    className={`rounded-lg border px-3 py-2 text-xs ${
                                                        ad.isActive
                                                            ? "border-[#C9A45C]/65 bg-[#C9A45C]/14 text-[#F6E8C4]"
                                                            : "border-[#222633] bg-[#141720] text-[#C6C9D2]"
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className={`font-semibold ${ad.isActive ? "text-[#EFECE6]" : "text-[#C6C9D2]"}`}>
                                                            <span
                                                                className="mr-1"
                                                                style={{ color: `var(--planet-${ad.lord.toLowerCase()})` }}
                                                            >
                                                                {adMeta.symbol}
                                                            </span>
                                                            {md.lord} / {ad.lord}
                                                        </span>
                                                        {ad.isActive && (
                                                            <span className="rounded bg-[#C9A45C]/18 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#F2D591]">
                                                                Now
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="mt-1 font-mono text-[10.5px] text-[#8E95A6] tabular-nums">
                                                        {formatDateLong(ad.startDate)} – {formatDateLong(ad.endDate)}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
