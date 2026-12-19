import { useEffect, useRef, useState } from "react";
import {
    ChevronDown,
    FolderHeart,
    Hand,
    LogIn,
    RotateCcw,
    Settings,
    Sparkles,
    X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
    PALM_COMPOSER_PLACEHOLDERS,
    PALM_SAMPLE_QUESTIONS_BY_TAB,
    PALM_TABS,
    askPalmAi,
    askPalmFollowUpAi,
} from "@/lib/palmService";
import ParasharaLogo from "@/components/ParasharaLogo";
import AskComposer from "@/components/AskComposer";
import QaList from "@/components/QaList";
import RichText from "@/components/RichText";
import SectionTitle from "@/components/SectionTitle";
import { SectionWrapper, TabPanelWrapper } from "@/lib/MotionWrappers";

export default function PalmDashboardView({
    palmReading,
    profile,
    isGuest,
    savedChartsCount = 0,
    qaByTab = {},
    onUpdateQaByTab,
    onNewReading,
    onOpenSettings,
    onOpenSavedCharts,
    onSwitchToSignIn,
}) {
    const [activeTab, setActiveTab] = useState("overview");
    const [mobileTabsOpen, setMobileTabsOpen] = useState(false);
    const [showZoomPhoto, setShowZoomPhoto] = useState(false);
    const [scrollSignal, setScrollSignal] = useState(0);
    const qaListRef = useRef(null);
    const mobileMenuRef = useRef(null);
    const shouldReduceMotion = useReducedMotion();

    const meta = palmReading?.overviewMeta || {};
    const lines = Array.isArray(meta.lines) ? meta.lines : [];
    const activeDomain = palmReading?.domains?.[activeTab] || palmReading?.domains?.overview || {};
    const tabIndex = Math.max(0, PALM_TABS.findIndex((t) => t.id === activeTab)) + 1;
    const activeTabObj = PALM_TABS.find((t) => t.id === activeTab) ?? PALM_TABS[0];

    const initials = (profile?.name || palmReading?.input?.name || "U")
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

    const capturedDateLabel = palmReading?.input?.capturedAt
        ? new Date(palmReading.input.capturedAt).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
          })
        : "Today";

    useEffect(() => {
        if (scrollSignal === 0) return;
        const timer = setTimeout(() => {
            qaListRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
        return () => clearTimeout(timer);
    }, [scrollSignal]);

    useEffect(() => {
        if (!mobileTabsOpen) return;
        function handleOutside(e) {
            if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
                setMobileTabsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, [mobileTabsOpen]);

    async function handleAskQuestion(rawQuestion) {
        const cleaned = rawQuestion.trim();
        if (!cleaned) return;
        const rephrased = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
        const placeholderId = `qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const targetTab = activeTab;

        const loadingEntry = {
            id: placeholderId,
            originalQuestion: cleaned,
            rephrasedQuestion: rephrased.endsWith("?") ? rephrased : `${rephrased}?`,
            isLoading: true,
            followUps: [],
            askedAt: new Date(),
        };

        onUpdateQaByTab((prev) => ({
            ...prev,
            [targetTab]: [loadingEntry, ...(prev[targetTab] ?? [])],
        }));
        setScrollSignal((n) => n + 1);

        const startedAt = Date.now();
        const answered = await askPalmAi(cleaned, targetTab, palmReading);
        const elapsed = Date.now() - startedAt;
        if (elapsed < 600) {
            await new Promise((resolve) => setTimeout(resolve, 600 - elapsed));
        }

        onUpdateQaByTab((prev) => ({
            ...prev,
            [targetTab]: (prev[targetTab] ?? []).map((item) =>
                item.id === placeholderId ? { ...answered, id: placeholderId, isLoading: false } : item
            ),
        }));
    }

    async function handleFollowUp(tabId, parentId, rawFollowUp) {
        const cleaned = rawFollowUp.trim();
        if (!cleaned) return;
        const rephrased = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
        const fuId = `fu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const parentEntry = (qaByTab[tabId] ?? []).find((item) => item.id === parentId);

        const loadingFu = {
            id: fuId,
            rephrasedQuestion: rephrased.endsWith("?") ? rephrased : `${rephrased}?`,
            isLoading: true,
            askedAt: new Date(),
        };

        onUpdateQaByTab((prev) => ({
            ...prev,
            [tabId]: (prev[tabId] ?? []).map((item) =>
                item.id === parentId
                    ? { ...item, followUps: [...(item.followUps ?? []), loadingFu] }
                    : item
            ),
        }));

        const startedAt = Date.now();
        const answeredFu = await askPalmFollowUpAi(cleaned, parentEntry, tabId, palmReading);
        const elapsed = Date.now() - startedAt;
        if (elapsed < 500) {
            await new Promise((resolve) => setTimeout(resolve, 500 - elapsed));
        }

        onUpdateQaByTab((prev) => ({
            ...prev,
            [tabId]: (prev[tabId] ?? []).map((item) =>
                item.id === parentId
                    ? {
                          ...item,
                          followUps: (item.followUps ?? []).map((fu) =>
                              fu.id === fuId ? { ...answeredFu, id: fuId, isLoading: false } : fu
                          ),
                      }
                    : item
            ),
        }));
    }

    function handleRemoveQa(tabId, qaId) {
        onUpdateQaByTab((prev) => ({
            ...prev,
            [tabId]: (prev[tabId] ?? []).filter((item) => item.id !== qaId),
        }));
    }

    return (
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-5 sm:py-8 space-y-6">
            {/* Header Summary */}
            <SectionWrapper>
                <header className="rounded-2xl border border-[#252935] bg-[#12141B]/95 p-5 sm:p-6 shadow-xl shadow-black/30 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                            <ParasharaLogo className="h-11 w-11 shrink-0 mt-0.5 hidden sm:block" />
                            <div>
                                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                    <span className="inline-flex items-center gap-1 rounded border border-[#C9A45C]/40 bg-[#C9A45C]/12 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#E6CB8E]">
                                        <Hand className="h-3 w-3" />
                                        Palm Reading
                                    </span>
                                    <span className="text-[#3A4052]">·</span>
                                    <span className="font-mono text-[10px] text-[#8D93A3]">
                                        Right Palm Verified
                                    </span>
                                    <span className="text-[#3A4052]">·</span>
                                    <span className="font-mono text-[10px] text-[#8D93A3]">
                                        {isGuest ? "Guest Session" : "Cloud Synced"}
                                    </span>
                                </div>
                                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#EFECE6] leading-tight">
                                    {palmReading?.input?.name || "Palm Reading"}
                                </h1>
                                <p className="mt-1 text-xs sm:text-sm text-[#9BA0AD]">
                                    {capturedDateLabel}
                                    {palmReading?.input?.gender ? ` · ${palmReading.input.gender}` : ""}
                                    {meta.headline ? ` · ${meta.headline}` : ""}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {isGuest ? (
                                onSwitchToSignIn && (
                                    <button
                                        type="button"
                                        onClick={onSwitchToSignIn}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#C9A45C]/45 bg-[#C9A45C]/12 px-3 text-xs sm:text-sm font-medium text-[#E6CB8E] transition-colors hover:bg-[#C9A45C]/20 cursor-pointer"
                                    >
                                        <LogIn className="h-4 w-4 shrink-0" />
                                        <span>Sign in to save</span>
                                    </button>
                                )
                            ) : (
                                onOpenSavedCharts && (
                                    <button
                                        type="button"
                                        onClick={onOpenSavedCharts}
                                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#323748] bg-[#171A23] px-3 text-xs sm:text-sm font-medium text-[#EFECE6] transition-colors hover:border-[#C9A45C]/55 cursor-pointer"
                                    >
                                        <FolderHeart className="h-4 w-4 shrink-0 text-[#C9A45C]" />
                                        <span className="hidden md:inline">Saved Charts</span>
                                        {savedChartsCount > 0 && (
                                            <span className="rounded bg-[#C9A45C]/18 px-1.5 py-0.5 font-mono text-[10px] leading-none text-[#E6CB8E]">
                                                {savedChartsCount}
                                            </span>
                                        )}
                                    </button>
                                )
                            )}
                            <button
                                type="button"
                                onClick={onOpenSettings}
                                aria-label="Open Settings"
                                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#323748] bg-[#171A23] px-3 text-xs sm:text-sm font-medium text-[#EFECE6] transition-colors hover:border-[#C9A45C]/55 cursor-pointer"
                            >
                                {profile?.photoDataUrl ? (
                                    <img
                                        src={profile.photoDataUrl}
                                        alt=""
                                        className="h-5 w-5 shrink-0 rounded-full object-cover"
                                    />
                                ) : (
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C9A45C]/20 font-mono text-[9.5px] font-semibold text-[#E6CB8E]">
                                        {initials}
                                    </span>
                                )}
                                <Settings className="h-3.5 w-3.5 shrink-0 text-[#9BA0AD]" />
                                <span className="hidden sm:inline">Settings</span>
                            </button>
                            <button
                                type="button"
                                onClick={onNewReading}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#323748] bg-[#171A23] px-3 text-xs sm:text-sm font-medium text-[#D0D3DC] transition-colors hover:border-[#C95C5C]/50 hover:text-[#F2A7A7] cursor-pointer"
                            >
                                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                                <span className="hidden md:inline">New Reading</span>
                            </button>
                        </div>
                    </div>

                    {/* Key Palm Pills */}
                    <div className="flex flex-wrap items-center gap-2.5 border-t border-[#222633] pt-4">
                        <span className="rounded-lg border border-[#2C3140] bg-[#171A24] px-3 py-1.5 text-xs text-[#E6E3DC]">
                            <span className="mr-1.5 font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                Hand Type
                            </span>
                            <strong className="font-semibold text-[#F2D591]">
                                {meta.handElement || "Balanced"} Hand
                            </strong>
                        </span>
                        <span className="rounded-lg border border-[#2C3140] bg-[#171A24] px-3 py-1.5 text-xs text-[#E6E3DC]">
                            <span className="mr-1.5 font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                Dominant Mount
                            </span>
                            <strong className="font-semibold">{meta.dominantMount || "—"}</strong>
                        </span>
                        <span className="rounded-lg border border-[#C9A45C]/40 bg-[#C9A45C]/10 px-3 py-1.5 text-xs text-[#E6CB8E] inline-flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Hast Rekha Shastra · Gemini Vision</span>
                        </span>
                    </div>
                </header>
            </SectionWrapper>

            {/* Right Palm Photo & Major Lines Summary */}
            <SectionWrapper delay={0.05}>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {palmReading?.thumbnailDataUrl && (
                        <div className="lg:col-span-4 rounded-2xl border border-[#252935] bg-[#12141B] p-4 flex flex-col items-center justify-center gap-3">
                            <button
                                type="button"
                                onClick={() => setShowZoomPhoto(true)}
                                className="group relative overflow-hidden rounded-xl border border-[#2C3140] bg-[#0D0F15] w-full flex items-center justify-center cursor-zoom-in"
                            >
                                <img
                                    src={palmReading.thumbnailDataUrl}
                                    alt="Analyzed right palm"
                                    className="max-h-72 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                                />
                            </button>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#8D93A3]">
                                Right Palm · Click to enlarge
                            </p>
                        </div>
                    )}

                    <div
                        className={`${
                            palmReading?.thumbnailDataUrl ? "lg:col-span-8" : "lg:col-span-12"
                        } rounded-2xl border border-[#252935] bg-[#12141B] p-5 space-y-4`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#EFECE6]">
                                Detected Major Lines
                            </h2>
                            <span className="font-mono text-[10px] uppercase tracking-wider text-[#8D93A3]">
                                {lines.length} Lines Mapped
                            </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {lines.map((line) => (
                                <div
                                    key={line.name}
                                    className="rounded-xl border border-[#252935] bg-[#171A24] p-3.5 space-y-1"
                                >
                                    <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#C9A45C]">
                                        {line.name}
                                    </p>
                                    <p className="text-xs sm:text-[13px] leading-relaxed text-[#D0D3DC]">
                                        {line.summary}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </SectionWrapper>

            {/* Navigation Tabs (Equal-width on desktop, dropdown on mobile) */}
            <div className="space-y-4">
                <div className="relative lg:hidden" ref={mobileMenuRef}>
                    <button
                        type="button"
                        onClick={() => setMobileTabsOpen((o) => !o)}
                        className="flex w-full items-center justify-between rounded-xl border border-[#2A2F3E] bg-[#12141B] px-4 py-3 text-sm font-medium text-[#EFECE6]"
                    >
                        <span className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-[#C9A45C]">0{tabIndex}</span>
                            {activeTabObj.label}
                        </span>
                        <ChevronDown
                            className={`h-4 w-4 text-[#9BA0AD] transition-transform ${
                                mobileTabsOpen ? "rotate-180" : ""
                            }`}
                        />
                    </button>
                    {mobileTabsOpen && (
                        <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-[#2A2F3E] bg-[#12141B] shadow-2xl">
                            {PALM_TABS.map((tab, idx) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => {
                                        setActiveTab(tab.id);
                                        setMobileTabsOpen(false);
                                    }}
                                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                                        activeTab === tab.id
                                            ? "bg-[#C9A45C] text-[#0B0C10] font-semibold"
                                            : "text-[#C5C8D1] hover:bg-[#191D28]"
                                    }`}
                                >
                                    <span>
                                        <span className="mr-2 font-mono text-[10px] opacity-75">
                                            0{idx + 1}
                                        </span>
                                        {tab.label}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <nav
                    aria-label="Palm reading sections"
                    className="hidden lg:grid lg:grid-cols-6 gap-1.5 rounded-xl border border-[#252935] bg-[#12141B] p-1.5"
                >
                    {PALM_TABS.map((tab) => {
                        const selected = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`rounded-lg px-2 py-2.5 text-center text-xs font-medium transition-colors cursor-pointer ${
                                    selected
                                        ? "bg-[#C9A45C] text-[#0B0C10] font-semibold shadow-sm"
                                        : "text-[#9BA0AD] hover:bg-[#191D28] hover:text-[#EFECE6]"
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </nav>

                {/* Gemini-style AI Composer for the active Palm tab */}
                <AskComposer
                    placeholder={PALM_COMPOSER_PLACEHOLDERS[activeTab] || PALM_COMPOSER_PLACEHOLDERS.overview}
                    sampleQuestions={PALM_SAMPLE_QUESTIONS_BY_TAB[activeTab] || []}
                    onAsk={handleAskQuestion}
                />
            </div>

            {/* Active Tab Q&A + Structured Reading */}
            <TabPanelWrapper tabKey={activeTab}>
                <div className="space-y-6">
                    <QaList
                        items={qaByTab[activeTab] || []}
                        scrollRef={qaListRef}
                        onRemove={(qaId) => handleRemoveQa(activeTab, qaId)}
                        onFollowUp={(parentId, text) => handleFollowUp(activeTab, parentId, text)}
                    />

                    <section className="rounded-2xl border border-[#252935] bg-[#12141B] p-5 sm:p-7 space-y-6">
                        <SectionTitle
                            index={tabIndex}
                            title={activeDomain.title || activeTabObj.label}
                            subtitle={activeDomain.subtitle || "Based on your verified right palm"}
                        />

                        {activeDomain.inSimpleWords && (
                            <div className="rounded-xl border-l-2 border-[#C9A45C] bg-[#C9A45C]/10 px-4 py-3.5 text-sm leading-relaxed text-[#EFECE6]">
                                <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#E6CB8E]">
                                    In Simple Words
                                </span>
                                <RichText text={activeDomain.inSimpleWords} />
                            </div>
                        )}

                        {activeDomain.keySignals && activeDomain.keySignals.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                {activeDomain.keySignals.map((sig, i) => (
                                    <span
                                        key={i}
                                        className="rounded-full border border-[#2F3547] bg-[#171A24] px-3 py-1 font-mono text-[10.5px] text-[#D0D3DC]"
                                    >
                                        {sig}
                                    </span>
                                ))}
                            </div>
                        )}

                        {activeDomain.palmistryAnalysis && (
                            <div className="space-y-1.5">
                                <h3 className="font-mono text-[10.5px] uppercase tracking-widest text-[#C9A45C]">
                                    Palmistry Breakdown
                                </h3>
                                <p className="text-sm leading-7 text-[#C6C9D2]">
                                    <RichText text={activeDomain.palmistryAnalysis} />
                                </p>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {activeDomain.presentInsight && (
                                <div className="rounded-xl border border-[#252935] bg-[#171A24] p-4 space-y-1.5">
                                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#E6CB8E]">
                                        Why The Present Feels This Way
                                    </p>
                                    <p className="text-xs sm:text-sm leading-relaxed text-[#D0D3DC]">
                                        <RichText text={activeDomain.presentInsight} />
                                    </p>
                                </div>
                            )}
                            {activeDomain.futureOutlook && (
                                <div className="rounded-xl border border-[#252935] bg-[#171A24] p-4 space-y-1.5">
                                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#E6CB8E]">
                                        What Unfolds Next
                                    </p>
                                    <p className="text-xs sm:text-sm leading-relaxed text-[#D0D3DC]">
                                        <RichText text={activeDomain.futureOutlook} />
                                    </p>
                                </div>
                            )}
                        </div>

                        {activeDomain.guidance && activeDomain.guidance.length > 0 && (
                            <div className="rounded-xl border border-[#2A2F3E] bg-[#0F1117] p-4 space-y-2">
                                <p className="font-mono text-[10.5px] uppercase tracking-widest text-[#C9A45C]">
                                    Practical Guidance
                                </p>
                                <ul className="space-y-1.5 text-xs sm:text-sm text-[#C6C9D2] list-disc list-inside">
                                    {activeDomain.guidance.map((tip, i) => (
                                        <li key={i}>{tip}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </section>
                </div>
            </TabPanelWrapper>

            {/* Enlarge Right Palm Modal */}
            <AnimatePresence>
                {showZoomPhoto && palmReading?.thumbnailDataUrl && (
                    <motion.div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
                        initial={shouldReduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                        onClick={() => setShowZoomPhoto(false)}
                    >
                        <div className="relative max-w-2xl w-full flex flex-col items-center">
                            <button
                                type="button"
                                onClick={() => setShowZoomPhoto(false)}
                                aria-label="Close preview"
                                className="absolute -top-10 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                            >
                                <X className="h-4 w-4" />
                            </button>
                            <img
                                src={palmReading.thumbnailDataUrl}
                                alt="Enlarged right palm"
                                className="max-h-[80vh] w-auto rounded-xl border border-[#2A2F3E] shadow-2xl"
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
