import { useEffect, useState } from "react";
import { ArrowUp, CornerDownRight, Loader2, MessageSquareText, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import RichText from "@/components/RichText";

const THINKING_PHRASES = [
    "Reading planetary houses & dignities…",
    "Cross-checking D9 Navamsha & Dashas…",
    "Checking live Gochar transits…",
    "Translating into plain language…",
];

function ThinkingIndicator({ compact = false }) {
    const [idx, setIdx] = useState(0);

    useEffect(() => {
        const t = setInterval(() => {
            setIdx((prev) => (prev + 1) % THINKING_PHRASES.length);
        }, 480);
        return () => clearInterval(t);
    }, []);

    return (
        <div
            className={`flex items-center gap-3 ${compact ? "py-1.5 text-xs" : "py-2 text-sm"} text-[#C5C8D1]`}
            role="status"
            aria-live="polite"
        >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#C9A45C]/40 bg-[#C9A45C]/12 text-[#E6CB8E]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
                <p className="font-medium text-[#E6CB8E]">{THINKING_PHRASES[idx]}</p>
                <div className="h-1.5 w-3/4 overflow-hidden rounded-full bg-[#222633]">
                    <div className="h-full w-1/2 animate-pulse rounded-full bg-[#C9A45C]/65" />
                </div>
            </div>
        </div>
    );
}

function FollowUpComposer({ onSubmit }) {
    const [text, setText] = useState("");

    function handleSend(e) {
        e.preventDefault();
        const cleaned = text.trim();
        if (!cleaned) return;
        onSubmit(cleaned);
        setText("");
    }

    return (
        <form
            onSubmit={handleSend}
            className="mt-3 flex items-center gap-2 rounded-xl border border-[#282D3D] bg-[#0D0F15] px-3 py-1.5 transition-colors focus-within:border-[#C9A45C]/60"
        >
            <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-[#7A8091]" aria-hidden="true" />
            <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ask a follow-up question…"
                aria-label="Ask a follow-up question"
                className="w-full bg-transparent text-xs sm:text-[13px] text-[#EFECE6] placeholder-[#6B7182] outline-none"
            />
            <button
                type="submit"
                disabled={!text.trim()}
                aria-label="Send follow-up"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#C9A45C] text-[#0B0C10] transition-opacity hover:brightness-105 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
                <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" />
            </button>
        </form>
    );
}

export default function QaList({
    items = [],
    onRemove,
    onFollowUp,
    printMode = false,
    scrollRef = null,
}) {
    const shouldReduceMotion = useReducedMotion();

    if (!items || items.length === 0) return null;

    if (printMode) {
        const printableItems = items.filter((item) => !item.isLoading);
        if (printableItems.length === 0) return null;

        return (
            <div className="mb-3 space-y-2 print-avoid-break">
                <p className="font-mono text-[6.8pt] font-semibold uppercase tracking-wider text-[#7A5B22]">
                    Your Questions &amp; Shastra Answers ({printableItems.length})
                </p>
                {printableItems.map((item) => (
                    <div
                        key={item.id}
                        className="rounded border border-[#CDB98D] bg-[#FCFBF7] px-3 py-2 print-avoid-break"
                    >
                        <h4 className="font-serif text-[10pt] font-semibold text-[#141418] leading-snug">
                            {item.rephrasedQuestion}
                        </h4>
                        {item.plainExplanation && (
                            <p className="mt-1 rounded border-l-2 border-[#7A5B22] bg-[#F5EFE0] px-2.5 py-1 text-[7.9pt] leading-snug text-[#252730]">
                                <span className="font-semibold text-[#5C4315]">In Simple Words: </span>
                                <RichText text={item.plainExplanation} printMode />
                            </p>
                        )}
                        <p className="mt-1 text-[7.6pt] leading-snug text-[#343742]">
                            <span className="font-semibold text-[#4A4D58]">Astrological Details: </span>
                            <RichText text={item.answer} printMode />
                        </p>
                        <p className="mt-1 font-mono text-[6.3pt] text-[#7A5B22]">
                            Ref: {item.citation}
                        </p>

                        {item.followUps && item.followUps.filter((f) => !f.isLoading).length > 0 && (
                            <div className="mt-2 space-y-1.5 border-l-2 border-[#D5C39C] pl-2.5">
                                {item.followUps
                                    .filter((f) => !f.isLoading)
                                    .map((fu) => (
                                        <div key={fu.id} className="text-[7.5pt] leading-snug">
                                            <p className="font-semibold text-[#1C1E26]">
                                                Follow-up: {fu.rephrasedQuestion}
                                            </p>
                                            {fu.plainExplanation && (
                                                <p className="text-[#2D303B]">
                                                    <span className="font-semibold text-[#5C4315]">In Simple Words: </span>
                                                    <RichText text={fu.plainExplanation} printMode />
                                                </p>
                                            )}
                                            <p className="text-[#454956]">
                                                <RichText text={fu.answer} printMode />
                                            </p>
                                        </div>
                                    ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div ref={scrollRef} className="scroll-mt-6 space-y-3">
            <div className="flex items-center gap-2">
                <MessageSquareText className="h-4 w-4 text-[#C9A45C]" aria-hidden="true" />
                <h3 className="font-mono text-[11px] uppercase tracking-widest text-[#E6CB8E]">
                    Your Questions &amp; Shastra Answers ({items.length})
                </h3>
            </div>
            <AnimatePresence initial={false}>
                {items.map((item) => (
                    <motion.div
                        key={item.id}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: "easeOut" }}
                        className="rounded-xl border border-[#C9A45C]/40 bg-[#161923] p-4 sm:p-5 shadow-lg shadow-black/25 space-y-2.5"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <h4 className="font-serif text-lg sm:text-xl font-semibold text-[#F2D591] leading-snug flex items-center gap-2">
                                {item.isLoading && (
                                    <Sparkles className="h-4 w-4 shrink-0 text-[#C9A45C] animate-pulse" />
                                )}
                                {item.rephrasedQuestion}
                            </h4>
                            {!item.isLoading && onRemove && (
                                <button
                                    type="button"
                                    onClick={() => onRemove(item.id)}
                                    aria-label="Remove saved answer"
                                    className="rounded-md p-1 text-[#7D8394] transition-colors hover:bg-[#242838] hover:text-[#EFECE6] cursor-pointer"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>

                        {item.isLoading ? (
                            <ThinkingIndicator />
                        ) : (
                            <>
                                {item.plainExplanation && (
                                    <div className="rounded-lg border-l-2 border-[#C9A45C] bg-[#C9A45C]/10 px-3.5 py-2.5 text-sm leading-relaxed text-[#EFECE6]">
                                        <span className="mb-0.5 block font-mono text-[10px] uppercase tracking-wider text-[#E6CB8E]">
                                            In Simple Words
                                        </span>
                                        <RichText text={item.plainExplanation} />
                                    </div>
                                )}

                                <div className="text-xs sm:text-[13px] leading-6 text-[#C0C5D1]">
                                    <span className="mr-1.5 font-mono text-[10px] uppercase tracking-wider text-[#8C93A6]">
                                        Astrological Breakdown:
                                    </span>
                                    <RichText text={item.answer} />
                                </div>

                                <p className="font-mono text-[10px] text-[#9A8556]">
                                    Ref: {item.citation}
                                    {item.source === "gemini" && (
                                        <span className="ml-2 inline-flex items-center gap-1 rounded border border-[#C9A45C]/35 bg-[#C9A45C]/10 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-[#E6CB8E]">
                                            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                                            Gemini AI
                                        </span>
                                    )}
                                </p>

                                {item.followUps && item.followUps.length > 0 && (
                                    <div className="mt-3 space-y-2.5 border-l-2 border-[#C9A45C]/30 pl-3.5 pt-1">
                                        {item.followUps.map((fu) => (
                                            <div
                                                key={fu.id}
                                                className="rounded-lg border border-[#252935] bg-[#12141B] p-3 space-y-1.5"
                                            >
                                                <p className="font-serif text-base font-semibold text-[#E6CB8E]">
                                                    {fu.rephrasedQuestion}
                                                </p>
                                                {fu.isLoading ? (
                                                    <ThinkingIndicator compact />
                                                ) : (
                                                    <>
                                                        {fu.plainExplanation && (
                                                            <p className="text-xs sm:text-[13px] leading-relaxed text-[#EFECE6]">
                                                                <span className="font-mono text-[9.5px] uppercase tracking-wider text-[#C9A45C] mr-1.5">
                                                                    In Simple Words:
                                                                </span>
                                                                <RichText text={fu.plainExplanation} />
                                                            </p>
                                                        )}
                                                        <p className="text-xs leading-6 text-[#B8BDC9]">
                                                            <RichText text={fu.answer} />
                                                        </p>
                                                    </>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {onFollowUp && (
                                    <FollowUpComposer
                                        onSubmit={(text) => onFollowUp(item.id, text)}
                                    />
                                )}
                            </>
                        )}
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
}
