import { useState } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import {
    COMPOSER_PLACEHOLDERS_BY_TAB,
    SAMPLE_QUESTIONS_BY_TAB,
} from "@/shastra/qaEngine";

export default function AskComposer({ activeTab, activeTabLabel, onAsk }) {
    const [question, setQuestion] = useState("");
    const samples = SAMPLE_QUESTIONS_BY_TAB[activeTab] ?? SAMPLE_QUESTIONS_BY_TAB.overview;
    const placeholder =
        COMPOSER_PLACEHOLDERS_BY_TAB[activeTab] ?? COMPOSER_PLACEHOLDERS_BY_TAB.overview;

    function submitQuestion(text) {
        const cleaned = text.trim();
        if (!cleaned) return;
        onAsk(cleaned);
        setQuestion("");
    }

    function handleSubmit(e) {
        e.preventDefault();
        submitQuestion(question);
    }

    return (
        <div className="space-y-3">
            {/* Gemini-style prompt bar */}
            <form
                onSubmit={handleSubmit}
                className="group relative flex items-center gap-2 rounded-2xl border border-[#2C3142] bg-[#12141B] px-4 py-2.5 shadow-lg shadow-black/25 transition-all focus-within:border-[#C9A45C]/65 focus-within:shadow-[0_0_24px_-8px_rgba(201,164,92,0.35)]"
            >
                <Sparkles
                    className="h-4 w-4 shrink-0 text-[#C9A45C]"
                    aria-hidden="true"
                />
                <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder={placeholder}
                    aria-label={`Ask a question about ${activeTabLabel}`}
                    className="w-full bg-transparent text-sm text-[#EFECE6] placeholder-[#73798B] outline-none"
                />
                <button
                    type="submit"
                    disabled={!question.trim()}
                    aria-label="Ask Parashara"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C9A45C] to-[#DFBE78] text-[#0B0C10] transition-all hover:brightness-105 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                    <ArrowUp className="h-4 w-4 stroke-[2.5]" />
                </button>
            </form>

            {/* Tab-specific sample question chips */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#7A8091]">
                    Try asking:
                </span>
                {samples.map((q) => (
                    <button
                        key={q}
                        type="button"
                        onClick={() => submitQuestion(q)}
                        className="rounded-full border border-[#282D3D] bg-[#12141B] px-3 py-1.5 text-xs text-[#C6C9D2] transition-colors hover:border-[#C9A45C]/50 hover:bg-[#191D28] hover:text-[#F2D591] cursor-pointer"
                    >
                        {q}
                    </button>
                ))}
            </div>
        </div>
    );
}
