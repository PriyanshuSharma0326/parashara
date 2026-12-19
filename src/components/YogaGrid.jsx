import { Sparkles, AlertTriangle, Scale } from "lucide-react";

export default function YogaGrid({ yogas, printMode = false }) {
    if (!yogas || yogas.length === 0) {
        return (
            <p className={`text-sm ${printMode ? "text-[#555864]" : "text-[#9BA0AD]"}`}>
                No prominent classical Yoga formations were flagged under strict Parashari rules.
            </p>
        );
    }

    return (
        <div className={`grid gap-3.5 ${printMode ? "grid-cols-2 gap-2.5" : "grid-cols-1 md:grid-cols-2"}`}>
            {yogas.map((yoga) => {
                const isDosha = yoga.category === "Dosha / Caution";
                const isRaja = yoga.category === "Raja & Dhana";
                const Icon = isDosha ? AlertTriangle : isRaja ? Sparkles : Scale;

                const cardClasses = printMode
                    ? "rounded-md border border-[#D4D6DE] bg-[#FCFCFD] p-2.5 print-avoid-break"
                    : `rounded-xl border p-4 transition-colors ${
                          isDosha
                              ? "border-[#C9855C]/30 bg-[#1B1615]"
                              : "border-[#252935] bg-[#12141B] hover:border-[#C9A45C]/35"
                      }`;

                const strengthBadge = printMode
                    ? isDosha
                        ? "border-[#9C5427] bg-[#FDF3EC] text-[#7A3B14]"
                        : "border-[#7A5B22] bg-[#FAF4E4] text-[#5C4315]"
                    : isDosha
                        ? "border-[#E08A54]/45 bg-[#E08A54]/12 text-[#F0B086]"
                        : yoga.strength === "Strong"
                            ? "border-[#C9A45C]/55 bg-[#C9A45C]/15 text-[#F2D591]"
                            : "border-[#383E4F] bg-[#1A1E28] text-[#B8BDC9]";

                return (
                    <div key={yoga.id} className={cardClasses}>
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                                <Icon
                                    className={`shrink-0 ${printMode ? "h-3.5 w-3.5" : "h-4 w-4"} ${
                                        isDosha
                                            ? printMode
                                                ? "text-[#9C5427]"
                                                : "text-[#E08A54]"
                                            : printMode
                                                ? "text-[#7A5B22]"
                                                : "text-[#C9A45C]"
                                    }`}
                                    aria-hidden="true"
                                />
                                <h4
                                    className={`font-serif font-semibold leading-snug ${
                                        printMode ? "text-[10.5pt] text-[#141418]" : "text-lg text-[#EFECE6]"
                                    }`}
                                >
                                    {yoga.name}
                                </h4>
                            </div>
                            <span
                                className={`shrink-0 rounded border px-1.5 py-0.5 font-mono uppercase tracking-wider ${
                                    printMode ? "text-[6.2pt]" : "text-[10px]"
                                } ${strengthBadge}`}
                            >
                                {yoga.strength}
                            </span>
                        </div>

                        <p
                            className={`leading-relaxed mb-1.5 ${
                                printMode ? "text-[7.5pt] text-[#3B3E4A]" : "text-xs text-[#C6C9D2]"
                            }`}
                        >
                            {yoga.summary}
                        </p>
                        <p
                            className={`leading-relaxed ${
                                printMode ? "text-[7.5pt] text-[#555864]" : "text-xs text-[#9BA0AD]"
                            }`}
                        >
                            {yoga.effect}
                        </p>
                        <p
                            className={`mt-2 font-mono ${
                                printMode ? "text-[6.5pt] text-[#6B6E7A]" : "text-[10px] text-[#7D8394]"
                            }`}
                        >
                            Ref: {yoga.citation}
                        </p>
                    </div>
                );
            })}
        </div>
    );
}
