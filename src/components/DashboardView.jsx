import { useEffect, useRef, useState } from "react";
import {
    Printer,
    RotateCcw,
    Clock,
    LayoutGrid,
    Sparkles,
    Settings,
    ChevronDown,
    FolderHeart,
    AlertCircle,
    LogIn,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { askShastraAi, askShastraFollowUpAi } from "@/lib/geminiService";
import ParasharaLogo from "@/components/ParasharaLogo";
import KundliChart from "@/components/KundliChart";
import PlanetaryTable from "@/components/PlanetaryTable";
import YogaGrid from "@/components/YogaGrid";
import DashaTimeline from "@/components/DashaTimeline";
import DomainReportPanel from "@/components/DomainReportPanel";
import AskComposer from "@/components/AskComposer";
import QaList from "@/components/QaList";
import TimeSelect from "@/components/TimeSelect";
import Tooltip from "@/components/Tooltip";
import PrintReport from "@/components/PrintReport";
import SectionTitle from "@/components/SectionTitle";
import { TabPanelWrapper, SectionWrapper } from "@/lib/MotionWrappers";
import { formatTime12Hour } from "@/lib/formatters";

const HOUR_OPTIONS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

function to24HourString(hour12Str, minuteStr, period) {
    let h = Number(hour12Str);
    const m = Math.min(59, Math.max(0, Number(minuteStr) || 0));
    h = period === "AM" ? (h === 12 ? 0 : h) : h === 12 ? 12 : h + 12;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export default function DashboardView({
    chart,
    profile,
    isGuest,
    savedChartsCount = 0,
    qaByTab,
    onUpdateQaByTab,
    onAddBirthTime,
    onClear,
    onOpenSettings,
    onOpenSavedCharts,
    onSwitchToSignIn,
}) {
    const [chartStyle, setChartStyle] = useState("north");
    const [chartType, setChartType] = useState("D1");
    const [activeTab, setActiveTab] = useState("overview");
    const [mobileTabsOpen, setMobileTabsOpen] = useState(false);
    const [showTimePrompt, setShowTimePrompt] = useState(false);
    const [upgradeHour, setUpgradeHour] = useState("09");
    const [upgradeMin, setUpgradeMin] = useState("30");
    const [upgradePeriod, setUpgradePeriod] = useState("AM");
    const [scrollSignal, setScrollSignal] = useState(0);
    const qaListRef = useRef(null);
    const mobileMenuRef = useRef(null);

    const { input, ascendant, planets, dasha } = chart;
    const moon = planets.Moon;

    const tabs = [
        ...chart.reports.map((r) => ({ id: r.id, label: r.shortTitle })),
        { id: "yogas", label: `Yogas (${chart.yogas.length})` },
        { id: "dasha", label: "Dasha" },
    ];

    const activeTabObj = tabs.find((t) => t.id === activeTab) ?? tabs[0];
    const activeReport = chart.reports.find((r) => r.id === activeTab);
    const activeReportIndex = chart.reports.findIndex((r) => r.id === activeTab) + 1;
    const activeTabQa = qaByTab[activeTab] ?? [];

    const initials = (profile?.name || input.name || "U")
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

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

    // Ask question via Gemini AI (/api/ask) with automatic local Shastra fallback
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
        const answered = await askShastraAi(cleaned, targetTab, chart);
        const elapsed = Date.now() - startedAt;
        if (elapsed < 650) {
            await new Promise((resolve) => setTimeout(resolve, 650 - elapsed));
        }

        onUpdateQaByTab((prev) => ({
            ...prev,
            [targetTab]: (prev[targetTab] ?? []).map((item) =>
                item.id === placeholderId ? { ...answered, id: placeholderId, isLoading: false } : item
            ),
        }));
    }

    // Inline follow-up question inside an existing Q&A thread (Gemini AI + local fallback)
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
        const answeredFu = await askShastraFollowUpAi(cleaned, parentEntry, tabId, chart);
        const elapsed = Date.now() - startedAt;
        if (elapsed < 550) {
            await new Promise((resolve) => setTimeout(resolve, 550 - elapsed));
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

    function handlePrint() {
        window.print();
    }

    return (
        <>
            {/* Screen Interactive Dashboard (hidden in print) */}
            <div className="no-print mx-auto w-full max-w-7xl px-4 sm:px-6 py-5 sm:py-8 space-y-6">
                {/* Header Summary */}
                <SectionWrapper>
                    <header className="rounded-2xl border border-[#252935] bg-[#12141B]/95 p-5 sm:p-6 shadow-xl shadow-black/30 space-y-4">
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                            <div className="flex items-start gap-3.5">
                                <ParasharaLogo className="h-11 w-11 shrink-0 mt-0.5 hidden sm:block" />
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                        <span className="font-mono text-[10px] uppercase tracking-widest text-[#C9A45C]">
                                            Parashara
                                        </span>
                                        <span className="text-[#3A4052]">·</span>
                                        <span className="font-mono text-[10px] text-[#8D93A3]">
                                            Ayanamsa {chart.ayanamsaFormatted} ({chart.nodeMode === "true" ? "True" : "Mean"} Nodes)
                                        </span>
                                        <span className="text-[#3A4052]">·</span>
                                        <span className="font-mono text-[10px] text-[#8D93A3]">
                                            {isGuest ? "Guest Session" : "Cloud Synced"}
                                        </span>
                                    </div>
                                    <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#EFECE6] leading-tight">
                                        {input.name}
                                    </h1>
                                    <p className="mt-1 text-xs sm:text-sm text-[#9BA0AD]">
                                        {input.date} ·{" "}
                                        {input.birthTimeKnown === false
                                            ? "Time Unknown (Solar/Noon Baseline)"
                                            : `${formatTime12Hour(input.time)} (${chart.timezoneOffsetFormatted})`}{" "}
                                        · {input.cityName}
                                        {input.gender ? ` · ${input.gender}` : ""}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={handlePrint}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#C9A45C] to-[#D9B973] px-3.5 text-xs sm:text-sm font-semibold text-[#0B0C10] shadow-md transition-transform hover:brightness-105 active:scale-[0.98] cursor-pointer"
                                >
                                    <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span className="hidden sm:inline">Print / Save PDF</span>
                                    <span className="sm:hidden">PDF</span>
                                </button>
                                {isGuest ? (
                                    onSwitchToSignIn && (
                                        <button
                                            type="button"
                                            onClick={onSwitchToSignIn}
                                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#C9A45C]/45 bg-[#C9A45C]/12 px-3 text-xs sm:text-sm font-medium text-[#E6CB8E] transition-colors hover:bg-[#C9A45C]/20 cursor-pointer"
                                            title="Sign in so you don't lose this analysis when refreshing"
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
                                    onClick={onClear}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#323748] bg-[#171A23] px-3 text-xs sm:text-sm font-medium text-[#D0D3DC] transition-colors hover:border-[#C95C5C]/50 hover:text-[#F2A7A7] cursor-pointer"
                                >
                                    <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span className="hidden md:inline">New Chart</span>
                                </button>
                            </div>
                        </div>

                        {/* Key Summary Pills */}
                        <div className="flex flex-wrap items-center gap-2.5 border-t border-[#222633] pt-4">
                            <span className="rounded-lg border border-[#2C3140] bg-[#171A24] px-3 py-1.5 text-xs text-[#E6E3DC]">
                                <span className="mr-1.5 font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                    Lagna
                                </span>
                                <strong className="font-semibold text-[#F2D591]">
                                    {ascendant.rashi.name} {ascendant.dms.shortFormatted}
                                </strong>
                            </span>
                            <span className="rounded-lg border border-[#2C3140] bg-[#171A24] px-3 py-1.5 text-xs text-[#E6E3DC]">
                                <span className="mr-1.5 font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                    Moon
                                </span>
                                <strong className="font-semibold">{moon.rashi.name}</strong>
                            </span>
                            <span className="rounded-lg border border-[#2C3140] bg-[#171A24] px-3 py-1.5 text-xs text-[#E6E3DC]">
                                <span className="mr-1.5 font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                    Nakshatra
                                </span>
                                <strong className="font-semibold">
                                    {moon.nakshatra.name} (P{moon.pada})
                                </strong>
                            </span>
                            {dasha.currentMahadasha && (
                                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A45C]/45 bg-[#C9A45C]/12 px-3 py-1.5 text-xs font-medium text-[#F2D591]">
                                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                    {dasha.currentMahadasha.lord}
                                    {dasha.currentAntardasha ? ` / ${dasha.currentAntardasha.lord}` : ""} Dasha
                                </span>
                            )}
                            {chart.transits?.sadeSati?.isActive && (
                                <span className="rounded-lg border border-[#E08A54]/45 bg-[#E08A54]/12 px-3 py-1.5 text-xs font-medium text-[#F0B086]">
                                    Sade Sati · {chart.transits.sadeSati.phase.split(" ")[0]}
                                </span>
                            )}
                        </div>

                        {/* Optional Unknown Birth Time Upgrade Banner */}
                        {input.birthTimeKnown === false && (
                            <div className="rounded-xl border border-[#C9A45C]/45 bg-[#C9A45C]/10 p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-start gap-2.5">
                                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E6CB8E]" />
                                        <div>
                                            <p className="text-sm font-semibold text-[#EFECE6]">
                                                Want a more accurate reading? Provide your exact birth timing.
                                            </p>
                                            <p className="text-xs text-[#C5C8D1]">
                                                Without birth time, Lagna, houses, and D9 Navamsha are approximate (noon solar chart). Your Moon/Sun signs and planetary dignities are still accurate.
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowTimePrompt((v) => !v)}
                                        className="shrink-0 rounded-lg bg-[#C9A45C] px-3.5 py-2 text-xs font-semibold text-[#0B0C10] hover:brightness-105 cursor-pointer"
                                    >
                                        {showTimePrompt ? "Cancel" : "Add Birth Time"}
                                    </button>
                                </div>

                                {showTimePrompt && (
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            const time24 = to24HourString(upgradeHour, upgradeMin, upgradePeriod);
                                            onAddBirthTime?.(time24);
                                            setShowTimePrompt(false);
                                        }}
                                        className="flex flex-wrap items-center gap-2 border-t border-[#C9A45C]/25 pt-3"
                                    >
                                        <div className="w-20">
                                            <TimeSelect
                                                ariaLabel="Birth hour"
                                                value={upgradeHour}
                                                options={HOUR_OPTIONS}
                                                onChange={setUpgradeHour}
                                            />
                                        </div>
                                        <div className="w-20">
                                            <TimeSelect
                                                ariaLabel="Birth minute"
                                                value={upgradeMin}
                                                options={MINUTE_OPTIONS}
                                                onChange={setUpgradeMin}
                                            />
                                        </div>
                                        <div className="grid w-24 grid-cols-2 overflow-hidden rounded-lg border border-[#2A2F3E] bg-[#0D0F15]">
                                            {["AM", "PM"].map((p) => (
                                                <button
                                                    key={p}
                                                    type="button"
                                                    onClick={() => setUpgradePeriod(p)}
                                                    className={`py-2.5 text-xs font-semibold cursor-pointer ${
                                                        upgradePeriod === p
                                                            ? "bg-[#C9A45C] text-[#0B0C10]"
                                                            : "text-[#9BA0AD]"
                                                    }`}
                                                >
                                                    {p}
                                                </button>
                                            ))}
                                        </div>
                                        <button
                                            type="submit"
                                            className="rounded-lg bg-gradient-to-r from-[#C9A45C] to-[#D9B973] px-4 py-2.5 text-xs font-semibold text-[#0B0C10] hover:brightness-105 cursor-pointer"
                                        >
                                            Update Chart with Exact Time
                                        </button>
                                    </form>
                                )}
                            </div>
                        )}
                    </header>
                </SectionWrapper>

                {/* Chart Renderer + Planetary Positions Table */}
                <SectionWrapper delay={0.06} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-4 rounded-2xl border border-[#252935] bg-[#12141B] p-4 sm:p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center rounded-lg border border-[#2A2F3E] bg-[#0D0F15] p-0.5">
                                <Tooltip
                                    title="D1 Lagna (Rashi)"
                                    align="left"
                                    content="Your primary birth chart showing overall life path, personality, career, relationships, and outward events."
                                >
                                    <button
                                        type="button"
                                        onClick={() => setChartType("D1")}
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                            chartType === "D1"
                                                ? "bg-[#C9A45C] text-[#0B0C10]"
                                                : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                        }`}
                                    >
                                        D1 Lagna
                                    </button>
                                </Tooltip>
                                <Tooltip
                                    title="D9 Navamsha"
                                    content="The 9th divisional chart of inner strength, marriage, and maturity—checks whether D1 promises truly hold up over time."
                                >
                                    <button
                                        type="button"
                                        onClick={() => setChartType("D9")}
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                            chartType === "D9"
                                                ? "bg-[#C9A45C] text-[#0B0C10]"
                                                : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                        }`}
                                    >
                                        D9 Navamsha
                                    </button>
                                </Tooltip>
                            </div>

                            <div className="flex items-center rounded-lg border border-[#2A2F3E] bg-[#0D0F15] p-0.5">
                                <Tooltip
                                    title="North Indian Layout"
                                    content="Diamond style: houses stay fixed (1st house always top-center), while zodiac signs rotate by number (1 = Aries through 12 = Pisces)."
                                >
                                    <button
                                        type="button"
                                        onClick={() => setChartStyle("north")}
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                            chartStyle === "north"
                                                ? "bg-[#C9A45C] text-[#0B0C10] font-semibold shadow-sm"
                                                : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                        }`}
                                    >
                                        North
                                    </button>
                                </Tooltip>
                                <Tooltip
                                    title="South Indian Layout"
                                    align="right"
                                    content="Grid style: zodiac signs stay fixed clockwise around the border, while your rising house (Lagna) rotates and is marked with a corner diagonal."
                                >
                                    <button
                                        type="button"
                                        onClick={() => setChartStyle("south")}
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                            chartStyle === "south"
                                                ? "bg-[#C9A45C] text-[#0B0C10] font-semibold shadow-sm"
                                                : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                        }`}
                                    >
                                        South
                                    </button>
                                </Tooltip>
                            </div>
                        </div>

                        <div className="mx-auto max-w-[380px]">
                            <KundliChart
                                placements={chartType === "D1" ? chart.d1Chart : chart.d9Chart}
                                lagnaSignIndex={
                                    chartType === "D1"
                                        ? ascendant.rashi.index
                                        : ascendant.d9Rashi.index
                                }
                                style={chartStyle}
                                chartType={chartType}
                            />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#222633] pt-3 font-mono text-[10px] text-[#8B91A1]">
                            <span className="inline-flex items-center gap-1">
                                <LayoutGrid className="h-3 w-3 text-[#C9A45C]" />
                                {chartType === "D1"
                                    ? `D1 Lagna: ${ascendant.rashi.name}`
                                    : `D9 Lagna: ${ascendant.d9Rashi.name}`}
                            </span>
                            <span>(R) Retro · (c) Combust · (v) Vargottama</span>
                        </div>
                    </div>

                    <div className="lg:col-span-8 space-y-3">
                        <div className="flex items-center justify-between px-1">
                            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#EFECE6]">
                                Planetary Positions &amp; Dignities
                            </h2>
                            <span className="font-mono text-[10px] uppercase tracking-wider text-[#8B91A1]">
                                Whole Sign · Sidereal Lahiri
                            </span>
                        </div>
                        <PlanetaryTable chart={chart} />
                        <p className="px-1 font-mono text-[10.5px] text-[#7A8091]">
                            Panchadha Maitri dignities computed per Brihat Parashara Hora Shastra Ch. 15. Special aspects included for Mars (4,7,8), Jupiter (5,7,9), Saturn (3,7,10), and Nodes (5,7,9).
                        </p>
                    </div>
                </SectionWrapper>

                {/* Equal-Width Desktop Tabs / Clean Mobile Dropdown + Composer + Report */}
                <SectionWrapper delay={0.1} className="space-y-5">
                    {/* Desktop: Equal-Width 9-Column Grid */}
                    <nav
                        aria-label="Shastra Analysis Domains"
                        className="hidden lg:grid lg:grid-cols-9 gap-1 rounded-xl border border-[#252935] bg-[#12141B] p-1.5"
                    >
                        {tabs.map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`w-full rounded-lg px-2 py-2.5 text-center text-xs font-medium whitespace-nowrap truncate transition-colors cursor-pointer ${
                                        isActive
                                            ? "bg-[#C9A45C] text-[#0B0C10] shadow-sm font-semibold"
                                            : "text-[#9BA0AD] hover:bg-[#191D28] hover:text-[#EFECE6]"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </nav>

                    {/* Mobile / Tablet: Clean Custom Dropdown */}
                    <div ref={mobileMenuRef} className="relative lg:hidden">
                        <button
                            type="button"
                            onClick={() => setMobileTabsOpen((v) => !v)}
                            aria-expanded={mobileTabsOpen}
                            className="flex w-full items-center justify-between rounded-xl border border-[#2A2F3E] bg-[#12141B] px-4 py-3 text-sm font-medium text-[#EFECE6] shadow-sm cursor-pointer"
                        >
                            <span className="flex items-center gap-2">
                                <span className="font-mono text-[10px] uppercase tracking-wider text-[#C9A45C]">
                                    Section
                                </span>
                                <span className="font-semibold">{activeTabObj.label}</span>
                            </span>
                            <ChevronDown
                                className={`h-4 w-4 text-[#C9A45C] transition-transform ${
                                    mobileTabsOpen ? "rotate-180" : ""
                                }`}
                            />
                        </button>

                        <AnimatePresence>
                            {mobileTabsOpen && (
                                <motion.ul
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 3 }}
                                    transition={{ duration: 0.14 }}
                                    className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-[#2D3242] bg-[#141720] p-1 shadow-2xl shadow-black/70"
                                >
                                    {tabs.map((tab) => {
                                        const isActive = activeTab === tab.id;
                                        return (
                                            <li key={tab.id}>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setActiveTab(tab.id);
                                                        setMobileTabsOpen(false);
                                                    }}
                                                    className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                                                        isActive
                                                            ? "bg-[#C9A45C] font-semibold text-[#0B0C10]"
                                                            : "text-[#C6C9D2] hover:bg-[#1E222E]"
                                                    }`}
                                                >
                                                    <span>{tab.label}</span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </motion.ul>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Gemini-Style Question Composer + Tab-Specific Sample Questions */}
                    <AskComposer
                        activeTab={activeTab}
                        activeTabLabel={activeTabObj.label}
                        onAsk={handleAskQuestion}
                    />

                    <div className="rounded-2xl border border-[#252935] bg-[#12141B]/70 p-5 sm:p-7 space-y-6">
                        {/* Your Questions & Shastra Answers at the TOP with Follow-Ups & Loading */}
                        {activeTabQa.length > 0 && (
                            <QaList
                                items={activeTabQa}
                                onRemove={(qaId) => handleRemoveQa(activeTab, qaId)}
                                onFollowUp={(parentId, text) => handleFollowUp(activeTab, parentId, text)}
                                scrollRef={qaListRef}
                            />
                        )}

                        <AnimatePresence mode="wait">
                            {activeTab === "yogas" && (
                                <TabPanelWrapper panelKey="yogas" className="space-y-5">
                                    <SectionTitle
                                        title="Classical Yogas & Doshas"
                                        subtitle="Evaluated strictly against house lordships, dignities, Drishti, D9 Navamsha, and classical cancellation rules."
                                    />
                                    <YogaGrid yogas={chart.yogas} />
                                    <div className="flex items-center gap-2 rounded-lg border border-[#252935] bg-[#0F1117] px-3.5 py-2.5 text-xs text-[#8D93A3]">
                                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#C9A45C]" />
                                        <span>
                                            Yoga results ripen most noticeably during the Vimshottari Mahadasha or Antardasha of the participating Grahas.
                                        </span>
                                    </div>
                                </TabPanelWrapper>
                            )}

                            {activeTab === "dasha" && (
                                <TabPanelWrapper panelKey="dasha" className="space-y-5">
                                    <DashaTimeline dasha={dasha} />
                                </TabPanelWrapper>
                            )}

                            {activeReport && (
                                <TabPanelWrapper panelKey={activeReport.id}>
                                    <DomainReportPanel
                                        report={activeReport}
                                        index={activeReportIndex}
                                    />
                                </TabPanelWrapper>
                            )}
                        </AnimatePresence>
                    </div>
                </SectionWrapper>
            </div>

            {/* Dedicated Multi-Page Print / PDF Report (visible only in @media print) */}
            <PrintReport chart={chart} chartStyle={chartStyle} qaByTab={qaByTab} />
        </>
    );
}
