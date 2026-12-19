export default function SectionTitle({ title, index, subtitle = "", printMode = false }) {
    return (
        <div className={printMode ? "mb-2" : "mb-5"}>
            <div className="flex items-center gap-3.5 select-none">
                <h2
                    className={`font-serif font-semibold tracking-tight flex items-center gap-2.5 ${
                        printMode
                            ? "text-[14pt] text-[#141418]"
                            : "text-2xl sm:text-[28px] text-[#EFECE6]"
                    }`}
                >
                    {index !== undefined && (
                        <span
                            className={`font-mono text-xs tracking-wider ${
                                printMode ? "text-[#7A5B22]" : "text-[#C9A45C]"
                            }`}
                        >
                            {String(index).padStart(2, "0")}.
                        </span>
                    )}
                    {title}
                </h2>
                <div
                    className={`h-[1px] flex-grow mt-1 ${
                        printMode
                            ? "bg-[#D5C39C]"
                            : "bg-gradient-to-r from-[#C9A45C]/40 to-transparent"
                    }`}
                />
            </div>
            {subtitle && (
                <p
                    className={`mt-1 text-xs sm:text-sm ${
                        printMode ? "text-[#555864]" : "text-[#9BA0AD]"
                    }`}
                >
                    {subtitle}
                </p>
            )}
        </div>
    );
}
