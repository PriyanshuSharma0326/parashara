import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { calculateVedicChart } from "@/engine/chart";
import { DEFAULT_THEME_SETTINGS, applyThemeToDocument } from "@/constants/themes";
import { auth, isFirebaseConfigured, onAuthStateChanged, signOut } from "@/lib/firebase";
import { loadUserWorkspace, saveUserWorkspace } from "@/lib/storageService";
import { checkServerBanStatus, readLocalBanFlag, setLocalBanFlag } from "@/lib/palmService";
import AuthView from "@/components/AuthView";
import IntakeView from "@/components/IntakeView";
import GeneratingChartLoader from "@/components/GeneratingChartLoader";
import DashboardView from "@/components/DashboardView";
import PalmDashboardView from "@/components/PalmDashboardView";
import BannedView from "@/components/BannedView";
import SettingsView from "@/components/SettingsView";
import SavedChartsView from "@/components/SavedChartsView";

const VIEW_PATHS = {
    auth: "/auth",
    intake: "/intake",
    generating: "/generating",
    dashboard: "/chart",
    palm: "/palm",
    savedCharts: "/saved-charts",
    settings: "/settings",
};

const PATH_TO_VIEW = Object.entries(VIEW_PATHS).reduce((acc, [viewKey, path]) => {
    acc[path] = viewKey;
    return acc;
}, {});

function getViewFromPath(pathname = "/") {
    const clean = (pathname || "/").replace(/\/+$/, "") || "/";
    return PATH_TO_VIEW[clean] || null;
}

function resolveAllowedView(requested, { isAuthenticated, isGuest, hasChart, hasPalm, hasPending }) {
    if (!isAuthenticated && !isGuest) {
        return "auth";
    }
    if (isAuthenticated && requested === "auth") {
        return "intake";
    }
    if (isGuest && requested === "auth") {
        return "auth";
    }
    if (requested === "savedCharts" && !isAuthenticated) {
        return hasChart ? "dashboard" : hasPalm ? "palm" : "intake";
    }
    if (requested === "dashboard" && !hasChart) {
        return "intake";
    }
    if (requested === "palm" && !hasPalm) {
        return "intake";
    }
    if (requested === "generating" && !hasPending) {
        return hasChart ? "dashboard" : hasPalm ? "palm" : "intake";
    }
    if (!requested || !VIEW_PATHS[requested]) {
        return "intake";
    }
    return requested;
}

function syncUrlForView(targetView, replace = false) {
    const targetPath = VIEW_PATHS[targetView] || "/auth";
    if (window.location.pathname !== targetPath) {
        const method = replace ? "replaceState" : "pushState";
        window.history[method]({ view: targetView }, "", targetPath);
    }
}

function makeChartRecord(computedChart, qaByTab = {}, existingId = null) {
    const now = new Date().toISOString();
    return {
        id: existingId || `chart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: "birth",
        input: computedChart.input,
        lagnaName: computedChart.ascendant.rashi.name,
        moonName: computedChart.planets.Moon.rashi.name,
        nakshatraName: computedChart.planets.Moon.nakshatra.name,
        qaByTab,
        createdAt: now,
        updatedAt: now,
    };
}

function makePalmRecord(reading, qaByTab = {}, existingId = null) {
    const now = new Date().toISOString();
    return {
        id: existingId || `palm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: "palm",
        input: reading.input,
        thumbnailDataUrl: reading.thumbnailDataUrl || "",
        overviewMeta: reading.overviewMeta || {},
        domains: reading.domains || {},
        qaByTab,
        createdAt: now,
        updatedAt: now,
    };
}

export default function App() {
    const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
    const [user, setUser] = useState(null);
    const [isGuest, setIsGuest] = useState(false);
    const [view, setView] = useState("auth"); // "auth" | "intake" | "generating" | "dashboard" | "settings" | "savedCharts"
    const [previousView, setPreviousView] = useState("intake");

    const [profile, setProfile] = useState({
        name: "",
        gender: "Male",
        photoDataUrl: "",
        birthDetails: null,
    });
    const [themeSettings, setThemeSettings] = useState(DEFAULT_THEME_SETTINGS);
    const [savedCharts, setSavedCharts] = useState([]);
    const [activeChartId, setActiveChartId] = useState(null);
    const [chart, setChart] = useState(null);
    const [palmReading, setPalmReading] = useState(null);
    const [qaByTab, setQaByTab] = useState({});
    const [banState, setBanState] = useState(() => readLocalBanFlag());
    const [pendingName, setPendingName] = useState("");
    const pendingChartRef = useRef(null);
    const isGuestRef = useRef(false);
    const userRef = useRef(null);
    const chartRef = useRef(null);
    const palmRef = useRef(null);

    useEffect(() => {
        isGuestRef.current = isGuest;
    }, [isGuest]);

    useEffect(() => {
        userRef.current = user;
    }, [user]);

    useEffect(() => {
        chartRef.current = chart;
    }, [chart]);

    useEffect(() => {
        palmRef.current = palmReading;
    }, [palmReading]);

    // Check server-side IP ban on mount
    useEffect(() => {
        let cancelled = false;
        checkServerBanStatus().then((serverBan) => {
            if (!cancelled && serverBan?.banned) {
                setLocalBanFlag(serverBan.reason);
                setBanState(serverBan);
            }
        });
        return () => {
            cancelled = true;
        };
    }, []);

    const navigate = useCallback((requestedView, { replace = false, scroll = true } = {}) => {
        const allowed = resolveAllowedView(requestedView, {
            isAuthenticated: Boolean(userRef.current),
            isGuest: isGuestRef.current,
            hasChart: Boolean(chartRef.current),
            hasPalm: Boolean(palmRef.current),
            hasPending: Boolean(pendingChartRef.current),
        });
        setView(allowed);
        syncUrlForView(allowed, replace || allowed !== requestedView);
        if (scroll) {
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    }, []);

    const shouldReduceMotion = useReducedMotion();

    // Apply theme mode (auto/light/dark) + accent color immediately
    useEffect(() => {
        applyThemeToDocument(themeSettings);
        if (themeSettings.mode === "auto" && window.matchMedia) {
            const mq = window.matchMedia("(prefers-color-scheme: light)");
            const handler = () => applyThemeToDocument(themeSettings);
            mq.addEventListener("change", handler);
            return () => mq.removeEventListener("change", handler);
        }
    }, [themeSettings]);

    // Handle browser Back/Forward with route protection
    useEffect(() => {
        if (!authReady) return;
        function handlePopState() {
            const requested = getViewFromPath(window.location.pathname);
            navigate(requested, { replace: true, scroll: false });
        }
        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, [authReady, navigate]);

    // Enforce initial route guard when Firebase is not configured
    useEffect(() => {
        if (isFirebaseConfigured) return;
        const requested = getViewFromPath(window.location.pathname);
        const allowed = resolveAllowedView(requested, {
            isAuthenticated: false,
            isGuest: isGuestRef.current,
            hasChart: Boolean(chartRef.current),
            hasPalm: Boolean(palmRef.current),
            hasPending: Boolean(pendingChartRef.current),
        });
        setView(allowed);
        syncUrlForView(allowed, true);
    }, []);

    // Listen to Firebase Auth state once on mount and hydrate saved Firestore workspace
    useEffect(() => {
        if (!isFirebaseConfigured || !auth) return;
        const unsub = onAuthStateChanged(auth, async (fbUser) => {
            const requested = getViewFromPath(window.location.pathname);
            if (fbUser) {
                setUser(fbUser);
                userRef.current = fbUser;
                setIsGuest(false);
                isGuestRef.current = false;

                const saved = await loadUserWorkspace(fbUser.uid);

                // Account-level permanent ban enforcement (persists across all devices)
                if (saved?.banned) {
                    const acctBan = {
                        banned: true,
                        reason: saved.bannedReason || "Account banned for violating safety policies.",
                        bannedAt: saved.bannedAt || null,
                    };
                    setLocalBanFlag(acctBan.reason);
                    setBanState(acctBan);
                    setAuthReady(true);
                    return;
                }

                const nextProfile = {
                    name: saved?.profile?.name || fbUser.displayName || "",
                    gender: saved?.profile?.gender || "Male",
                    photoDataUrl: saved?.profile?.photoDataUrl || fbUser.photoURL || "",
                    birthDetails: saved?.profile?.birthDetails || saved?.birthInput || null,
                };
                setProfile(nextProfile);

                if (saved?.themeSettings) {
                    setThemeSettings({ ...DEFAULT_THEME_SETTINGS, ...saved.themeSettings });
                }

                // Hydrate savedCharts (and migrate legacy single birthInput if present)
                let hydratedCharts = Array.isArray(saved?.savedCharts) ? saved.savedCharts : [];
                if (hydratedCharts.length === 0 && saved?.birthInput?.date) {
                    const legacyComputed = calculateVedicChart(saved.birthInput, new Date());
                    hydratedCharts = [makeChartRecord(legacyComputed, saved?.qaByTab || {})];
                }
                setSavedCharts(hydratedCharts);

                // Keep signed-in users on their allowed requested route (e.g. /settings or /saved-charts)
                const allowed = resolveAllowedView(requested || "intake", {
                    isAuthenticated: true,
                    isGuest: false,
                    hasChart: Boolean(chartRef.current),
                    hasPalm: Boolean(palmRef.current),
                    hasPending: Boolean(pendingChartRef.current),
                });
                setView(allowed);
                syncUrlForView(allowed, true);
            } else {
                setUser(null);
                userRef.current = null;
                const allowed = resolveAllowedView(requested, {
                    isAuthenticated: false,
                    isGuest: isGuestRef.current,
                    hasChart: Boolean(chartRef.current),
                    hasPalm: Boolean(palmRef.current),
                    hasPending: Boolean(pendingChartRef.current),
                });
                setView(allowed);
                syncUrlForView(allowed, true);
            }
            setAuthReady(true);
        });
        return () => unsub();
    }, []);

    function persistIfSignedIn(patch) {
        if (user && !isGuest) {
            saveUserWorkspace(user.uid, patch);
        }
    }

    function openSubView(target) {
        if (target === "savedCharts" && isGuestRef.current) {
            navigate(chartRef.current ? "dashboard" : "intake", { replace: true });
            return;
        }
        setPreviousView(view);
        navigate(target);
    }

    function handleGuestContinue() {
        isGuestRef.current = true;
        setIsGuest(true);
        navigate("intake", { replace: true });
    }

    // Generate a brand-new chart & store it into savedCharts automatically (signed-in only)
    function handleGenerate(birthInput) {
        const computed = calculateVedicChart(birthInput, new Date());
        const record = makeChartRecord(computed, {});
        pendingChartRef.current = { computed, record };
        setPendingName(birthInput.name);

        if (!isGuestRef.current) {
            setSavedCharts((prev) => {
                const next = [record, ...prev];
                persistIfSignedIn({ savedCharts: next });
                return next;
            });
            setActiveChartId(record.id);
        } else {
            setActiveChartId(null);
        }
        setQaByTab({});

        navigate("generating");
    }

    const handleLoadingComplete = useCallback(() => {
        if (pendingChartRef.current) {
            const computed = pendingChartRef.current.computed;
            chartRef.current = computed;
            setChart(computed);
            pendingChartRef.current = null;
        }
        navigate("dashboard", { replace: true });
    }, [navigate]);

    // Handle NSFW / policy ban immediately (persists to Firestore account + local marker)
    function handleBanned({ reason, bannedAt }) {
        const record = {
            banned: true,
            reason: reason || "Inappropriate or NSFW content uploaded.",
            bannedAt: bannedAt || new Date().toISOString(),
        };
        setLocalBanFlag(record.reason);
        setBanState(record);
        if (userRef.current && !isGuestRef.current) {
            saveUserWorkspace(userRef.current.uid, {
                banned: true,
                bannedReason: record.reason,
                bannedAt: record.bannedAt,
            });
        }
    }

    // Store completed right-palm reading & navigate to /palm
    function handlePalmReadingReady(reading) {
        const record = makePalmRecord(reading, {});
        palmRef.current = record;
        setPalmReading(record);
        setQaByTab({});

        if (!isGuestRef.current) {
            setSavedCharts((prev) => {
                const next = [record, ...prev];
                persistIfSignedIn({ savedCharts: next });
                return next;
            });
            setActiveChartId(record.id);
        } else {
            setActiveChartId(null);
        }
        navigate("palm");
    }

    // Open an existing saved birth chart OR palm reading instantly
    function handleOpenSavedChart(entry) {
        if (entry.type === "palm") {
            palmRef.current = entry;
            setPalmReading(entry);
            setActiveChartId(entry.id);
            setQaByTab(entry.qaByTab || {});
            navigate("palm");
            return;
        }
        const computed = calculateVedicChart(entry.input, new Date());
        chartRef.current = computed;
        setChart(computed);
        setActiveChartId(entry.id);
        setQaByTab(entry.qaByTab || {});
        navigate("dashboard");
    }

    function handleDeleteSavedChart(id) {
        setSavedCharts((prev) => {
            const next = prev.filter((c) => c.id !== id);
            persistIfSignedIn({ savedCharts: next });
            return next;
        });
        if (activeChartId === id) {
            chartRef.current = null;
            palmRef.current = null;
            setActiveChartId(null);
            setChart(null);
            setPalmReading(null);
            setQaByTab({});
        }
    }

    // Upgrade a solar/unknown-time chart live when user provides exact birth timing
    function handleAddBirthTime(time24) {
        if (!chart) return;
        const upgradedInput = {
            ...chart.input,
            time: time24,
            birthTimeKnown: true,
        };
        const computed = calculateVedicChart(upgradedInput, new Date());
        chartRef.current = computed;
        setChart(computed);

        if (activeChartId) {
            setSavedCharts((prev) => {
                const next = prev.map((c) =>
                    c.id === activeChartId
                        ? {
                              ...c,
                              input: upgradedInput,
                              lagnaName: computed.ascendant.rashi.name,
                              moonName: computed.planets.Moon.rashi.name,
                              nakshatraName: computed.planets.Moon.nakshatra.name,
                              updatedAt: new Date().toISOString(),
                          }
                        : c
                );
                persistIfSignedIn({ savedCharts: next });
                return next;
            });
        }
    }

    // Save Q&A threads both in state AND inside the active savedChart record
    function handleUpdateQaByTab(updater) {
        setQaByTab((prev) => {
            const next = typeof updater === "function" ? updater(prev) : updater;
            if (activeChartId) {
                setSavedCharts((chartsPrev) => {
                    const chartsNext = chartsPrev.map((c) =>
                        c.id === activeChartId
                            ? { ...c, qaByTab: next, updatedAt: new Date().toISOString() }
                            : c
                    );
                    persistIfSignedIn({ savedCharts: chartsNext });
                    return chartsNext;
                });
            }
            return next;
        });
    }

    function handleUpdateProfile(patch) {
        setProfile((prev) => {
            const next = { ...prev, ...patch };
            persistIfSignedIn({ profile: next });
            return next;
        });
    }

    // Settings "Save Birth Details" — ONLY saves profile.birthDetails (never generates a chart!)
    function handleSaveBirthDetails(details) {
        setProfile((prev) => {
            const next = {
                ...prev,
                name: details.name || prev.name,
                gender: details.gender || prev.gender,
                birthDetails: details,
            };
            persistIfSignedIn({ profile: next });
            return next;
        });
    }

    function handleUpdateTheme(patch) {
        setThemeSettings((prev) => {
            const next = { ...prev, ...patch };
            persistIfSignedIn({ themeSettings: next });
            return next;
        });
    }

    function handleNewChart() {
        navigate("intake");
    }

    async function handleSignOut() {
        if (auth && user) {
            await signOut(auth);
        }
        userRef.current = null;
        isGuestRef.current = false;
        chartRef.current = null;
        palmRef.current = null;
        setUser(null);
        setIsGuest(false);
        setChart(null);
        setPalmReading(null);
        setActiveChartId(null);
        setSavedCharts([]);
        setQaByTab({});
        setProfile({ name: "", gender: "Male", photoDataUrl: "", birthDetails: null });
        navigate("auth", { replace: true });
    }

    function handleSwitchToSignIn() {
        isGuestRef.current = false;
        setIsGuest(false);
        navigate("auth");
    }

    if (banState?.banned) {
        return <BannedView reason={banState.reason} bannedAt={banState.bannedAt} />;
    }

    if (!authReady) {
        return (
            <div className="obsidian-backdrop min-h-screen flex items-center justify-center">
                <p className="font-mono text-xs uppercase tracking-widest text-[#9BA0AD]">
                    Loading Parashara…
                </p>
            </div>
        );
    }

    return (
        <div className="obsidian-backdrop min-h-screen flex flex-col">
            <AnimatePresence mode="wait">
                {view === "auth" && (
                    <motion.div
                        key="auth"
                        className="flex-1 flex flex-col"
                        initial={shouldReduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        <AuthView onGuestContinue={handleGuestContinue} />
                    </motion.div>
                )}

                {view === "intake" && (
                    <motion.div
                        key="intake"
                        className="flex-1 flex flex-col"
                        initial={shouldReduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0, y: -10 }}
                        transition={{ duration: 0.24 }}
                    >
                        <IntakeView
                            isGuest={isGuest}
                            initialProfile={profile}
                            savedChartsCount={savedCharts.length}
                            onGenerate={handleGenerate}
                            onPalmReadingReady={handlePalmReadingReady}
                            onBanned={handleBanned}
                            onSwitchToSignIn={handleSwitchToSignIn}
                            onOpenSettings={() => openSubView("settings")}
                            onOpenSavedCharts={isGuest ? undefined : () => openSubView("savedCharts")}
                            onSignOut={isGuest ? undefined : handleSignOut}
                        />
                    </motion.div>
                )}

                {view === "generating" && (
                    <motion.div
                        key="generating"
                        className="flex-1 flex flex-col"
                        initial={shouldReduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.22 }}
                    >
                        <GeneratingChartLoader
                            name={pendingName}
                            onComplete={handleLoadingComplete}
                        />
                    </motion.div>
                )}

                {view === "dashboard" && chart && (
                    <motion.div
                        key="dashboard"
                        className="flex-1 flex flex-col"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.26 }}
                    >
                        <DashboardView
                            chart={chart}
                            profile={profile}
                            isGuest={isGuest}
                            savedChartsCount={savedCharts.length}
                            qaByTab={qaByTab}
                            onUpdateQaByTab={handleUpdateQaByTab}
                            onAddBirthTime={handleAddBirthTime}
                            onClear={handleNewChart}
                            onOpenSettings={() => openSubView("settings")}
                            onOpenSavedCharts={isGuest ? undefined : () => openSubView("savedCharts")}
                            onSwitchToSignIn={handleSwitchToSignIn}
                        />
                    </motion.div>
                )}

                {view === "palm" && palmReading && (
                    <motion.div
                        key="palm"
                        className="flex-1 flex flex-col"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.26 }}
                    >
                        <PalmDashboardView
                            palmReading={palmReading}
                            profile={profile}
                            isGuest={isGuest}
                            savedChartsCount={savedCharts.length}
                            qaByTab={qaByTab}
                            onUpdateQaByTab={handleUpdateQaByTab}
                            onNewReading={handleNewChart}
                            onOpenSettings={() => openSubView("settings")}
                            onOpenSavedCharts={isGuest ? undefined : () => openSubView("savedCharts")}
                            onSwitchToSignIn={handleSwitchToSignIn}
                        />
                    </motion.div>
                )}

                {view === "savedCharts" && !isGuest && user && (
                    <motion.div
                        key="savedCharts"
                        className="flex-1 flex flex-col"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.24 }}
                    >
                        <SavedChartsView
                            charts={savedCharts}
                            activeChartId={activeChartId}
                            isGuest={isGuest}
                            onOpenChart={handleOpenSavedChart}
                            onDeleteChart={handleDeleteSavedChart}
                            onNewChart={handleNewChart}
                            onBack={() =>
                                navigate(
                                    previousView === "dashboard" && chart
                                        ? "dashboard"
                                        : previousView === "palm" && palmReading
                                            ? "palm"
                                            : "intake"
                                )
                            }
                        />
                    </motion.div>
                )}

                {view === "settings" && (user || isGuest) && (
                    <motion.div
                        key="settings"
                        className="flex-1 flex flex-col"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.24 }}
                    >
                        <SettingsView
                            user={user}
                            isGuest={isGuest}
                            profile={profile}
                            chart={chart}
                            themeSettings={themeSettings}
                            onBack={() => navigate("intake")}
                            onUpdateProfile={handleUpdateProfile}
                            onSaveBirthDetails={handleSaveBirthDetails}
                            onUpdateTheme={handleUpdateTheme}
                            onSignOut={handleSignOut}
                            onSwitchToSignIn={handleSwitchToSignIn}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            <footer className="no-print border-t border-[#1D202B] py-5 text-center font-mono text-[10.5px] text-[#6D7384]">
                Parashara · Vedic Astrology &amp; Classical Shastra Analysis
            </footer>
        </div>
    );
}
