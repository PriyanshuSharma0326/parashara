import KundliChart from "@/components/KundliChart";
import PlanetaryTable from "@/components/PlanetaryTable";
import YogaGrid from "@/components/YogaGrid";
import DomainReportPanel from "@/components/DomainReportPanel";
import QaList from "@/components/QaList";
import SectionTitle from "@/components/SectionTitle";
import { formatDateLong, formatDateMonthYear, formatTime12Hour } from "@/lib/formatters";

export default function PrintReport({ chart, chartStyle, qaByTab = {} }) {
    const { input, ascendant, planets, dasha } = chart;
    const moon = planets.Moon;
    const yogaQa = qaByTab.yogas ?? [];
    const dashaQa = qaByTab.dasha ?? [];

    return (
        <div className="print-only bg-white text-[#141418]">
            {/* ===================== PAGE 1: HEADER + D1/D9 + TABLE ===================== */}
            <section className="space-y-4">
                <header className="border-b-2 border-[#7A5B22] pb-3 flex items-end justify-between gap-4">
                    <div>
                        <p className="font-mono text-[7pt] uppercase tracking-[0.2em] text-[#7A5B22]">
                            Parashara · Vedic Horoscope &amp; Classical Shastra Dossier
                        </p>
                        <h1 className="font-serif text-[22pt] font-semibold leading-tight text-[#141418]">
                            {input.name}
                        </h1>
                        <p className="text-[8pt] text-[#4A4D58] mt-0.5">
                            {input.date} ·{" "}
                            {input.birthTimeKnown === false
                                ? "Time Unknown (Solar/Noon Chart)"
                                : `${formatTime12Hour(input.time)} (${chart.timezoneOffsetFormatted})`}{" "}
                            · {input.cityName}
                            {input.gender ? ` · ${input.gender}` : ""}
                        </p>
                    </div>
                    <div className="text-right font-mono text-[7.2pt] text-[#3B3E4A] space-y-0.5 shrink-0">
                        <p>
                            <span className="text-[#7A5B22] font-semibold">Lahiri Ayanamsa:</span>{" "}
                            {chart.ayanamsaFormatted}
                        </p>
                        <p>
                            <span className="text-[#7A5B22] font-semibold">Nodes:</span>{" "}
                            {chart.nodeMode === "true" ? "True Rahu/Ketu" : "Mean Rahu/Ketu"}
                        </p>
                        <p>
                            <span className="text-[#7A5B22] font-semibold">UTC:</span>{" "}
                            {chart.utcDate.toISOString().slice(0, 16).replace("T", " ")}Z
                        </p>
                    </div>
                </header>

                {/* Core Summary Strip */}
                <div className="grid grid-cols-4 gap-2">
                    {[
                        { label: "Lagna (Ascendant)", value: `${ascendant.rashi.name} ${ascendant.dms.shortFormatted}` },
                        { label: "Moon Rashi", value: `${moon.rashi.name} (${moon.rashi.sanskrit})` },
                        { label: "Birth Nakshatra", value: `${moon.nakshatra.name} · P${moon.pada}` },
                        {
                            label: "Active Dasha",
                            value: dasha.currentMahadasha
                                ? `${dasha.currentMahadasha.lord} / ${dasha.currentAntardasha?.lord ?? "—"}`
                                : "—",
                        },
                    ].map((item) => (
                        <div
                            key={item.label}
                            className="rounded border border-[#D4D6DE] bg-[#FAF8F3] px-2.5 py-1.5"
                        >
                            <p className="font-mono text-[6pt] uppercase tracking-wider text-[#7A5B22]">
                                {item.label}
                            </p>
                            <p className="text-[8.5pt] font-semibold text-[#141418] leading-snug">
                                {item.value}
                            </p>
                        </div>
                    ))}
                </div>

                {/* Both D1 & D9 Charts Side-by-Side */}
                <div className="grid grid-cols-2 gap-4 print-avoid-break">
                    <div className="rounded-md border border-[#D4D6DE] bg-white p-2.5">
                        <p className="mb-1.5 text-center font-serif text-[11pt] font-semibold text-[#141418]">
                            D1 · Lagna / Rashi Chart{" "}
                            <span className="font-mono text-[6.8pt] font-normal text-[#6B6E7A]">
                                ({chartStyle === "south" ? "South Indian" : "North Indian"})
                            </span>
                        </p>
                        <div className="mx-auto max-w-[245px]">
                            <KundliChart
                                placements={chart.d1Chart}
                                lagnaSignIndex={ascendant.rashi.index}
                                style={chartStyle}
                                chartType="D1"
                                printMode
                            />
                        </div>
                    </div>
                    <div className="rounded-md border border-[#D4D6DE] bg-white p-2.5">
                        <p className="mb-1.5 text-center font-serif text-[11pt] font-semibold text-[#141418]">
                            D9 · Navamsha Chart{" "}
                            <span className="font-mono text-[6.8pt] font-normal text-[#6B6E7A]">
                                (D9 Lagna: {ascendant.d9Rashi.name})
                            </span>
                        </p>
                        <div className="mx-auto max-w-[245px]">
                            <KundliChart
                                placements={chart.d9Chart}
                                lagnaSignIndex={ascendant.d9Rashi.index}
                                style={chartStyle}
                                chartType="D9"
                                printMode
                            />
                        </div>
                    </div>
                </div>

                {/* Planetary Positions Table */}
                <div className="print-avoid-break">
                    <p className="mb-1.5 font-serif text-[12pt] font-semibold text-[#141418]">
                        Planetary Positions, Dignities &amp; Vedic Drishti
                    </p>
                    <PlanetaryTable chart={chart} printMode />
                    <p className="mt-1 font-mono text-[6.3pt] text-[#6B6E7A]">
                        Legend: (R) Retrograde · (c) Combust · (v) Vargottama (same sign in D1 &amp; D9). Whole Sign houses counted from Lagna.
                    </p>
                </div>

                {/* Compact Vimshottari Mahadasha Overview */}
                <div className="print-avoid-break">
                    <p className="mb-1 font-serif text-[11pt] font-semibold text-[#141418]">
                        Vimshottari Mahadasha Sequence (Balance at Birth: {dasha.startingLord}{" "}
                        {dasha.balanceYearsAtBirth.toFixed(2)} yrs)
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                        {dasha.mahadashas.map((md) => (
                            <div
                                key={md.lord}
                                className={`rounded border px-2 py-1 text-[7pt] font-mono ${
                                    md.isActive
                                        ? "border-[#7A5B22] bg-[#FAF4E4] text-[#4A3611] font-semibold"
                                        : "border-[#DCDEE5] bg-white text-[#353844]"
                                }`}
                            >
                                {md.lord} {md.isActive ? "(Active)" : ""}:{" "}
                                {formatDateMonthYear(md.startDate)} – {formatDateMonthYear(md.endDate)}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="border-t border-[#D2D4DC] pt-2 text-[7.2pt] font-mono text-[#6B6E7A] flex items-center justify-between">
                    <span>Parashara · Vedic Astrology &amp; Classical Shastra Report</span>
                    <span>Lahiri Sidereal · VSOP87 Ephemeris</span>
                </div>
            </section>

            {/* ===================== PAGE 2+: YOGAS + ALL 7 DOMAINS ===================== */}
            <section className="print-page-break space-y-4">
                <SectionTitle
                    index={0}
                    title="Classical Yogas & Doshas"
                    subtitle="Deterministic checks grounded in Brihat Parashara Hora Shastra, Phaladeepika, and Brihat Jataka"
                    printMode
                />
                <YogaGrid yogas={chart.yogas} printMode />
                {yogaQa.length > 0 && <QaList items={yogaQa} printMode />}

                <div className="pt-2 space-y-6">
                    {chart.reports.map((report, i) => (
                        <div key={report.id} className={i > 0 && i % 2 === 0 ? "print-page-break" : ""}>
                            <DomainReportPanel
                                report={report}
                                index={i + 1}
                                forceExpanded
                                printMode
                                savedQa={qaByTab[report.id] ?? []}
                            />
                        </div>
                    ))}
                </div>

                {dashaQa.length > 0 && (
                    <div className="print-avoid-break pt-2">
                        <SectionTitle
                            index={8}
                            title="Dasha Timeline — Saved Questions"
                            printMode
                        />
                        <QaList items={dashaQa} printMode />
                    </div>
                )}

                <footer className="print-avoid-break pt-4 mt-4 border-t border-[#D2D4DC]">
                    <div className="flex items-center justify-between text-[7pt] font-mono text-[#6B6E7A]">
                        <span>Generated by Parashara on {formatDateLong(chart.generatedAt)}</span>
                        <span>Ephemeris: VSOP87 / astronomy-engine · Lahiri Chitrapaksha</span>
                    </div>
                </footer>
            </section>
        </div>
    );
}
