import { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Info } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import SectionTitle from "@/components/SectionTitle";
import RichText from "@/components/RichText";
import QaList from "@/components/QaList";

export default function DomainReportPanel({
    report,
    index,
    forceExpanded = false,
    printMode = false,
    savedQa = [],
}) {
    const [isOpen, setIsOpen] = useState(false);
    const shouldReduceMotion = useReducedMotion();
    const showCitations = forceExpanded || isOpen;

    return (
        <article className={printMode ? "print-section mb-5" : "space-y-6"}>
            <SectionTitle
                index={index}
                title={report.title}
                subtitle={report.subtitle}
                printMode={printMode}
            />

            {/* Saved Q&A printed right at the top of this domain's PDF section */}
            {printMode && savedQa.length > 0 && <QaList items={savedQa} printMode />}

            {/* Key Indicators Strip */}
            <div
                className={`grid gap-2.5 ${
                    printMode
                        ? "grid-cols-4 gap-2 mb-3 print-avoid-break"
                        : "grid-cols-2 lg:grid-cols-4"
                }`}
            >
                {report.keyIndicators.map((ind) => (
                    <div
                        key={ind.label}
                        className={
                            printMode
                                ? "rounded border border-[#D4D6DE] bg-[#FAF8F3] px-2.5 py-1.5"
                                : "rounded-xl border border-[#252935] bg-[#12141B] px-3.5 py-3"
                        }
                    >
                        <p
                            className={`font-mono uppercase tracking-wider ${
                                printMode ? "text-[6.2pt] text-[#7A5B22]" : "text-[10px] text-[#C9A45C]"
                            }`}
                        >
                            {ind.label}
                        </p>
                        <p
                            className={`mt-0.5 font-medium leading-snug ${
                                printMode ? "text-[7.8pt] text-[#141418]" : "text-xs sm:text-[13px] text-[#EFECE6]"
                            }`}
                        >
                            {ind.value}
                        </p>
                    </div>
                ))}
            </div>

            {/* Executive Summary */}
            <div
                className={
                    printMode
                        ? "mb-3 rounded border-l-2 border-[#7A5B22] bg-[#FAF8F3] px-3 py-2 text-[8.4pt] leading-relaxed text-[#1E2028] print-avoid-break"
                        : "rounded-xl border-l-2 border-[#C9A45C] bg-[#141720] px-5 py-4 text-sm sm:text-[15px] leading-relaxed text-[#E3E0D9]"
                }
            >
                <RichText text={report.executiveSummary} printMode={printMode} />
            </div>

            {/* Structured Shastra Sections (Present Why / Future Forecast / Blueprint) */}
            <div className={printMode ? "space-y-2.5" : "space-y-4"}>
                {report.sections.map((section) => (
                    <section
                        key={section.heading}
                        className={
                            printMode
                                ? "rounded border border-[#E2E4EB] bg-white px-3 py-2 print-avoid-break"
                                : "rounded-xl border border-[#252935] bg-[#12141B] p-5"
                        }
                    >
                        <h3
                            className={`font-serif font-semibold ${
                                printMode ? "text-[10.5pt] text-[#141418] mb-1" : "text-xl text-[#EFECE6] mb-2"
                            }`}
                        >
                            {section.heading}
                        </h3>
                        <p
                            className={`leading-relaxed ${
                                printMode ? "text-[8.1pt] text-[#2A2D38]" : "text-sm leading-7 text-[#C5C8D1]"
                            }`}
                        >
                            <RichText text={section.body} printMode={printMode} />
                        </p>
                        {section.bullets && section.bullets.length > 0 && (
                            <ul
                                className={`space-y-1 ${
                                    printMode ? "mt-1.5 pl-4 list-disc text-[7.8pt] text-[#353844]" : "mt-3 space-y-2 pl-5 list-disc text-sm text-[#C3C7D2]"
                                }`}
                            >
                                {section.bullets.map((b, i) => (
                                    <li key={i}>
                                        <RichText text={b} printMode={printMode} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                ))}
            </div>

            {/* Practical Classical Guidance */}
            {report.guidance && report.guidance.length > 0 && (
                <div
                    className={
                        printMode
                            ? "mt-2.5 rounded border border-[#D5C39C] bg-[#FCFBF7] px-3 py-2 print-avoid-break"
                            : "rounded-xl border border-[#C9A45C]/25 bg-[#C9A45C]/6 p-5"
                    }
                >
                    <p
                        className={`font-mono uppercase tracking-widest mb-1.5 ${
                            printMode ? "text-[6.8pt] text-[#7A5B22]" : "text-[11px] text-[#E6CB8E]"
                        }`}
                    >
                        Practical Shastra Guidance
                    </p>
                    <ul
                        className={`list-disc pl-4 space-y-1 ${
                            printMode ? "text-[7.9pt] text-[#2A2D38]" : "text-sm text-[#D7D4CD] space-y-1.5 pl-5"
                        }`}
                    >
                        {report.guidance.map((g, i) => (
                            <li key={i}>{g}</li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Non-medical Disclaimer if present */}
            {report.disclaimer && (
                <div
                    className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 ${
                        printMode
                            ? "mt-2 border-[#C99B6B] bg-[#FDF7F0] text-[7.3pt] text-[#5C3D1E] print-avoid-break"
                            : "border-[#C9855C]/35 bg-[#1B1615] text-xs text-[#DFC4B2]"
                    }`}
                >
                    <Info className={`mt-0.5 shrink-0 ${printMode ? "h-3 w-3" : "h-4 w-4 text-[#E08A54]"}`} />
                    <p>{report.disclaimer}</p>
                </div>
            )}

            {/* Collapsible Astrological & Shastra Basis Panel */}
            <div
                className={
                    printMode
                        ? "mt-2.5 rounded border border-[#D2D4DC] bg-[#F7F8FA] overflow-hidden print-avoid-break"
                        : "rounded-xl border border-[#2C3140] bg-[#0F1117] overflow-hidden"
                }
            >
                {printMode ? (
                    <div className="px-3 py-1.5 border-b border-[#D2D4DC] flex items-center gap-1.5 bg-[#EFECE4]">
                        <BookOpen className="h-3 w-3 text-[#7A5B22]" />
                        <span className="font-mono text-[6.9pt] font-semibold uppercase tracking-wider text-[#4A3B1B]">
                            Astrological &amp; Shastra Basis ({report.citations.length} Citations)
                        </span>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => setIsOpen((v) => !v)}
                        aria-expanded={showCitations}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#151822] cursor-pointer"
                    >
                        <div className="flex items-center gap-2.5">
                            <BookOpen className="h-4 w-4 text-[#C9A45C]" aria-hidden="true" />
                            <span className="text-sm font-medium text-[#E6CB8E]">
                                Astrological &amp; Shastra Basis
                            </span>
                            <span className="rounded-full border border-[#C9A45C]/35 bg-[#C9A45C]/10 px-2 py-0.5 font-mono text-[10px] text-[#D7BA7A]">
                                {report.citations.length}
                            </span>
                        </div>
                        {showCitations ? (
                            <ChevronUp className="h-4 w-4 text-[#9BA0AD]" />
                        ) : (
                            <ChevronDown className="h-4 w-4 text-[#9BA0AD]" />
                        )}
                    </button>
                )}

                {printMode ? (
                    <div className="divide-y divide-[#E2E4EB]">
                        {report.citations.map((cit, i) => (
                            <div key={i} className="px-3 py-1.5 text-[7.3pt] leading-snug">
                                <span className="font-semibold text-[#141418]">{cit.factor}:</span>{" "}
                                <span className="text-[#2E313D]">{cit.statement}</span>{" "}
                                <span className="font-mono text-[6.6pt] text-[#7A5B22]">— {cit.source}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <AnimatePresence initial={false}>
                        {showCitations && (
                            <motion.div
                                initial={shouldReduceMotion ? false : { height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={shouldReduceMotion ? undefined : { height: 0, opacity: 0 }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: "easeOut" }}
                                className="overflow-hidden"
                            >
                                <div className="border-t border-[#222633] divide-y divide-[#1D212D]">
                                    {report.citations.map((cit, i) => (
                                        <div key={i} className="px-4 py-3 text-xs leading-relaxed">
                                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                                <span className="font-semibold text-[#EFECE6]">{cit.factor}</span>
                                                <span className="font-mono text-[10px] text-[#C9A45C]">{cit.source}</span>
                                            </div>
                                            <p className="mt-1 text-[#C5C8D1]">{cit.statement}</p>
                                            <p className="mt-0.5 text-[#8D93A3]">{cit.implication}</p>
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                )}
            </div>
        </article>
    );
}
