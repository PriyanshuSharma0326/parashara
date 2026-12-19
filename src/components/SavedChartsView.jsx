import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Trash2, Compass, Clock, MapPin, AlertCircle, X, Hand } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { formatTime12Hour } from "@/lib/formatters";
import { SectionWrapper } from "@/lib/MotionWrappers";

export default function SavedChartsView({
    charts = [],
    activeChartId,
    isGuest,
    onOpenChart,
    onDeleteChart,
    onNewChart,
    onBack,
}) {
    const [pendingDelete, setPendingDelete] = useState(null);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        if (!pendingDelete) return;
        function handleKeyDown(e) {
            if (e.key === "Escape") {
                setPendingDelete(null);
            }
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [pendingDelete]);

    function handleConfirmDelete() {
        if (!pendingDelete) return;
        onDeleteChart(pendingDelete.id);
        setPendingDelete(null);
    }

    return (
        <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={onBack}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#2A2F3E] bg-[#12141B] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#EFECE6] transition-colors hover:border-[#C9A45C]/55 cursor-pointer"
                    >
                        <ArrowLeft className="h-4 w-4 text-[#C9A45C]" />
                        Back
                    </button>
                    <div>
                        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#EFECE6]">
                            Saved Charts
                        </h1>
                        <p className="text-xs text-[#9BA0AD]">
                            {isGuest
                                ? "Charts generated during this session (clears on refresh)."
                                : "All charts synced safely to your account."}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onNewChart}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#C9A45C] to-[#D9B973] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B0C10] hover:brightness-105 cursor-pointer"
                >
                    <Plus className="h-4 w-4" />
                    New Chart
                </button>
            </div>

            {charts.length === 0 ? (
                <SectionWrapper>
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#252935] bg-[#12141B] px-6 py-16 text-center">
                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#C9A45C]/40 bg-[#C9A45C]/12 text-[#E6CB8E]">
                            <Compass className="h-6 w-6" />
                        </div>
                        <h2 className="font-serif text-2xl font-semibold text-[#EFECE6]">
                            No saved charts yet
                        </h2>
                        <p className="mt-1.5 max-w-sm text-sm text-[#9BA0AD]">
                            Generate your first birth chart to save it here along with its Shastra analysis and Q&amp;A threads.
                        </p>
                        <button
                            type="button"
                            onClick={onNewChart}
                            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#C9A45C] to-[#D9B973] px-5 py-2.5 text-sm font-semibold text-[#0B0C10] hover:brightness-105 cursor-pointer"
                        >
                            <Plus className="h-4 w-4" />
                            Generate a Chart
                        </button>
                    </div>
                </SectionWrapper>
            ) : (
                <SectionWrapper>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {charts.map((entry) => {
                            const inp = entry.input || {};
                            const isPalm = entry.type === "palm";
                            const isActive = entry.id === activeChartId;
                            const unknownTime = inp.birthTimeKnown === false;
                            const qaCount = Object.values(entry.qaByTab || {}).reduce(
                                (sum, arr) => sum + (Array.isArray(arr) ? arr.filter((x) => !x.isLoading).length : 0),
                                0
                            );
                            const dateLabel = isPalm
                                ? inp.capturedAt
                                    ? new Date(inp.capturedAt).toLocaleDateString("en-IN", {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                      })
                                    : "Recent reading"
                                : inp.date;

                            return (
                                <article
                                    key={entry.id}
                                    className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                                        isActive
                                            ? "border-[#C9A45C]/55 bg-[#151822]"
                                            : "border-[#252935] bg-[#12141B] hover:border-[#C9A45C]/35"
                                    }`}
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <span
                                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider ${
                                                    isPalm
                                                        ? "border-[#6CC49B]/45 bg-[#6CC49B]/12 text-[#88D1AC]"
                                                        : "border-[#C9A45C]/45 bg-[#C9A45C]/12 text-[#E6CB8E]"
                                                }`}
                                            >
                                                {isPalm ? (
                                                    <Hand className="h-3 w-3" />
                                                ) : (
                                                    <Compass className="h-3 w-3" />
                                                )}
                                                {isPalm ? "Palm Reading" : "Birth Chart"}
                                            </span>
                                            {isActive && (
                                                <span className="shrink-0 rounded-full border border-[#C9A45C]/50 bg-[#C9A45C]/15 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-[#E6CB8E]">
                                                    Open
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <h2 className="font-serif text-xl font-semibold text-[#EFECE6] leading-snug truncate">
                                                    {inp.name || (isPalm ? "Palm Reading" : "Untitled Chart")}
                                                </h2>
                                                <p className="mt-0.5 text-xs text-[#9BA0AD]">
                                                    {dateLabel}
                                                    {inp.gender ? ` · ${inp.gender}` : ""}
                                                </p>
                                            </div>
                                            {isPalm && entry.thumbnailDataUrl && (
                                                <img
                                                    src={entry.thumbnailDataUrl}
                                                    alt="Right palm"
                                                    className="h-12 w-12 shrink-0 rounded-lg border border-[#2C3140] object-cover"
                                                />
                                            )}
                                        </div>

                                        {isPalm ? (
                                            <div className="space-y-1 text-xs text-[#B8BDC9]">
                                                <p className="truncate">
                                                    {entry.overviewMeta?.headline || "Verified right palm analysis"}
                                                </p>
                                                <div className="flex flex-wrap gap-1.5 pt-1">
                                                    {entry.overviewMeta?.handElement && (
                                                        <span className="rounded border border-[#2C3140] bg-[#171A24] px-2 py-0.5 font-mono text-[10px] text-[#E6E3DC]">
                                                            {entry.overviewMeta.handElement} Hand
                                                        </span>
                                                    )}
                                                    {entry.overviewMeta?.dominantMount && (
                                                        <span className="rounded border border-[#2C3140] bg-[#171A24] px-2 py-0.5 font-mono text-[10px] text-[#C5C8D1]">
                                                            {entry.overviewMeta.dominantMount} Mount
                                                        </span>
                                                    )}
                                                    {qaCount > 0 && (
                                                        <span className="rounded border border-[#C9A45C]/35 bg-[#C9A45C]/10 px-2 py-0.5 font-mono text-[10px] text-[#E6CB8E]">
                                                            {qaCount} Q&amp;A
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="space-y-1 text-xs text-[#B8BDC9]">
                                                    <p className="flex items-center gap-1.5">
                                                        <Clock className="h-3.5 w-3.5 text-[#C9A45C]" />
                                                        {unknownTime ? (
                                                            <span className="inline-flex items-center gap-1 text-[#E5B08F]">
                                                                <AlertCircle className="h-3 w-3" />
                                                                Birth time unknown
                                                            </span>
                                                        ) : (
                                                            <span>{formatTime12Hour(inp.time)}</span>
                                                        )}
                                                    </p>
                                                    <p className="flex items-center gap-1.5 truncate">
                                                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C9A45C]" />
                                                        <span className="truncate">{inp.cityName}</span>
                                                    </p>
                                                </div>

                                                <div className="flex flex-wrap gap-1.5 pt-1">
                                                    <span className="rounded border border-[#2C3140] bg-[#171A24] px-2 py-0.5 font-mono text-[10px] text-[#E6E3DC]">
                                                        {unknownTime ? `~${entry.lagnaName}` : entry.lagnaName} Lagna
                                                    </span>
                                                    <span className="rounded border border-[#2C3140] bg-[#171A24] px-2 py-0.5 font-mono text-[10px] text-[#C5C8D1]">
                                                        {entry.moonName} Moon
                                                    </span>
                                                    {qaCount > 0 && (
                                                        <span className="rounded border border-[#C9A45C]/35 bg-[#C9A45C]/10 px-2 py-0.5 font-mono text-[10px] text-[#E6CB8E]">
                                                            {qaCount} Q&amp;A
                                                        </span>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    <div className="mt-4 flex items-center gap-2 border-t border-[#222633] pt-3">
                                        <button
                                            type="button"
                                            onClick={() => onOpenChart(entry)}
                                            className="flex-1 rounded-lg bg-[#C9A45C] px-3 py-2 text-xs font-semibold text-[#0B0C10] hover:brightness-105 cursor-pointer"
                                        >
                                            {isPalm ? "Open Reading" : "Open Chart"}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setPendingDelete(entry)}
                                            aria-label={`Delete ${inp.name || "saved"}'s ${isPalm ? "palm reading" : "chart"}`}
                                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#323748] bg-[#171A24] text-[#8D93A3] transition-colors hover:border-[#C95C5C]/50 hover:text-[#F2A7A7] cursor-pointer"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </SectionWrapper>
            )}

            {/* Delete Chart Confirmation Modal */}
            <AnimatePresence>
                {pendingDelete && (
                    <motion.div
                        key="delete-modal-backdrop"
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
                        initial={shouldReduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        onClick={() => setPendingDelete(null)}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-chart-title"
                    >
                        <motion.div
                            className="w-full max-w-md rounded-2xl border border-[#2A2F3E] bg-[#12141B] p-6 shadow-2xl shadow-black/50 space-y-4"
                            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
                            transition={{ duration: 0.18 }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C95C5C]/45 bg-[#C95C5C]/12 text-[#F2A7A7]">
                                        <Trash2 className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <h2
                                            id="delete-chart-title"
                                            className="font-serif text-xl font-semibold text-[#EFECE6]"
                                        >
                                            {pendingDelete.type === "palm" ? "Delete Palm Reading?" : "Delete Saved Chart?"}
                                        </h2>
                                        <p className="text-xs text-[#9BA0AD]">
                                            {pendingDelete.input?.name || (pendingDelete.type === "palm" ? "Palm Reading" : "Untitled Chart")}
                                            {pendingDelete.input?.date ? ` · ${pendingDelete.input.date}` : ""}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setPendingDelete(null)}
                                    aria-label="Close confirmation dialog"
                                    className="rounded-lg p-1 text-[#8D93A3] transition-colors hover:bg-[#1E222E] hover:text-[#EFECE6] cursor-pointer"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <p className="text-xs sm:text-sm leading-relaxed text-[#B8BDC9]">
                                This will permanently remove this chart and all of its saved Q&amp;A threads from your account. This action cannot be undone.
                            </p>

                            <div className="flex items-center justify-end gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setPendingDelete(null)}
                                    className="inline-flex h-9 items-center justify-center rounded-lg border border-[#323748] bg-[#171A24] px-4 text-xs sm:text-sm font-medium text-[#EFECE6] transition-colors hover:bg-[#222636] cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmDelete}
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#C95C5C]/55 bg-[#C95C5C] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:brightness-110 cursor-pointer"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Delete Chart
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </main>
    );
}
