import { useState, useRef, useEffect } from "react";
import { MapPin, SlidersHorizontal, Calendar, Clock, Loader2, LogIn, LogOut, Settings, FolderHeart, UserCheck, RotateCcw, X, Compass, Hand } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { COMMON_TIMEZONES, searchCities } from "@/constants/cities";
import { isValidTimezone } from "@/engine/timezone";
import { resolveTimezoneForCoordinates, searchLocationsOnline } from "@/lib/geocoding";
import ParasharaLogo from "@/components/ParasharaLogo";
import PalmIntakeCard from "@/components/PalmIntakeCard";
import DatePicker from "@/components/DatePicker";
import TimeSelect from "@/components/TimeSelect";
import Tooltip from "@/components/Tooltip";
import { SectionWrapper } from "@/lib/MotionWrappers";

const HOUR_OPTIONS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

function to12HourParts(time24 = "09:30") {
    const [hStr = "09", mStr = "30"] = time24.split(":");
    const h24 = Number(hStr);
    const period = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return {
        hour: String(h12).padStart(2, "0"),
        minute: String(Number(mStr)).padStart(2, "0"),
        period,
    };
}

function to24HourString(hour12Str, minuteStr, period) {
    let h = Number(hour12Str);
    const m = Math.min(59, Math.max(0, Number(minuteStr) || 0));
    if (period === "AM") {
        h = h === 12 ? 0 : h;
    } else {
        h = h === 12 ? 12 : h + 12;
    }
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export default function IntakeView({
    onGenerate,
    onPalmReadingReady,
    onBanned,
    isGuest = true,
    initialProfile = null,
    savedChartsCount = 0,
    onSwitchToSignIn,
    onOpenSettings,
    onOpenSavedCharts,
    onSignOut,
}) {
    const [readingMode, setReadingMode] = useState("birth"); // "birth" | "palm"
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        if (!showLogoutConfirm) return;
        function handleKeyDown(e) {
            if (e.key === "Escape") {
                setShowLogoutConfirm(false);
            }
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [showLogoutConfirm]);
    const [name, setName] = useState("");
    const [gender, setGender] = useState("Male");
    const [date, setDate] = useState("");
    const [birthTimeKnown, setBirthTimeKnown] = useState(true);
    const [hour12, setHour12] = useState("09");
    const [minute, setMinute] = useState("30");
    const [period, setPeriod] = useState("AM");
    const initials = (initialProfile?.name || name || "U")
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    const hasSavedBirthDetails = Boolean(initialProfile?.birthDetails?.date);

    const [cityQuery, setCityQuery] = useState("");
    const [selectedCity, setSelectedCity] = useState(null);
    const [showCityList, setShowCityList] = useState(false);
    const [cityResults, setCityResults] = useState(() =>
        searchCities("", 8).map((c) => ({
            ...c,
            displayLabel: `${c.name}, ${c.region}, ${c.country}`,
            source: "Offline",
        }))
    );
    const [searchingCity, setSearchingCity] = useState(false);
    const [resolvingTz, setResolvingTz] = useState(false);
    const [searchSource, setSearchSource] = useState("offline");

    const [manualMode, setManualMode] = useState(false);
    const [lat, setLat] = useState("28.6139");
    const [lng, setLng] = useState("77.2090");
    const [timezone, setTimezone] = useState("Asia/Kolkata");
    const [nodeMode, setNodeMode] = useState("mean");
    const [error, setError] = useState("");

    const hasAnyInput = Boolean(name.trim() || date || cityQuery.trim() || !birthTimeKnown);

    function handleClearForm() {
        setName("");
        setGender("Male");
        setDate("");
        setBirthTimeKnown(true);
        setHour12("09");
        setMinute("30");
        setPeriod("AM");
        setCityQuery("");
        setSelectedCity(null);
        setLat("28.6139");
        setLng("77.2090");
        setTimezone("Asia/Kolkata");
        setNodeMode("mean");
        setManualMode(false);
        setError("");
    }

    const dropdownRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(e) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setShowCityList(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Debounced global geocoding search (Open-Meteo + Photon OSM fallback + offline backup)
    useEffect(() => {
        if (!showCityList) return;
        const q = cityQuery.trim();
        if (q.length < 2) {
            setCityResults(
                searchCities(q, 8).map((c) => ({
                    ...c,
                    displayLabel: `${c.name}, ${c.region}, ${c.country}`,
                    source: "Offline",
                }))
            );
            setSearchSource("offline");
            setSearchingCity(false);
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setSearchingCity(true);
            try {
                const { results, mode } = await searchLocationsOnline(q, controller.signal);
                setCityResults(results);
                setSearchSource(mode);
            } catch (err) {
                if (err?.name !== "AbortError") {
                    setSearchSource("offline");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setSearchingCity(false);
                }
            }
        }, 280);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [cityQuery, showCityList]);

    async function handleSelectCity(city) {
        const label = city.displayLabel || `${city.name}, ${city.region}, ${city.country}`;
        setSelectedCity(city);
        setCityQuery(label);
        setLat(String(city.lat));
        setLng(String(city.lng));
        setShowCityList(false);
        setError("");

        if (city.timezone && isValidTimezone(city.timezone)) {
            setTimezone(city.timezone);
        } else {
            setResolvingTz(true);
            const resolvedTz = await resolveTimezoneForCoordinates(city.lat, city.lng);
            setTimezone(resolvedTz);
            setSelectedCity((prev) => (prev ? { ...prev, timezone: resolvedTz } : prev));
            setResolvingTz(false);
        }
    }

    function handleFillMyDetails() {
        const saved = initialProfile?.birthDetails;
        if (!saved) return;
        const parts = to12HourParts(saved.time || "09:30");
        setName(saved.name || initialProfile?.name || "");
        setGender(saved.gender || initialProfile?.gender || "Male");
        setDate(saved.date || "");
        setBirthTimeKnown(saved.birthTimeKnown !== false);
        setHour12(parts.hour);
        setMinute(parts.minute);
        setPeriod(parts.period);
        setCityQuery(saved.cityName || "");
        setSelectedCity({
            name: saved.cityName,
            lat: saved.lat,
            lng: saved.lng,
            timezone: saved.timezone,
        });
        setLat(String(saved.lat));
        setLng(String(saved.lng));
        setTimezone(saved.timezone || "Asia/Kolkata");
        setNodeMode(saved.nodeMode || "mean");
        setError("");
    }

    function handleSubmit(e) {
        e.preventDefault();
        setError("");

        const trimmedName = name.trim() || "John Doe";
        if (!date) {
            setError("Please select your date of birth.");
            return;
        }
        if (resolvingTz) {
            setError("Still resolving the selected location's timezone—please wait a moment.");
            return;
        }

        const parsedLat = Number(lat);
        const parsedLng = Number(lng);
        if (!Number.isFinite(parsedLat) || parsedLat < -66.5 || parsedLat > 66.5) {
            setError("Latitude must be between -66.5° and +66.5°.");
            return;
        }
        if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
            setError("Longitude must be between -180° and +180°.");
            return;
        }
        if (!selectedCity && !manualMode) {
            setError("Please select a birth location from the search list or enable manual coordinates.");
            return;
        }
        if (!isValidTimezone(timezone)) {
            setError('Invalid timezone. Use an IANA name like "Asia/Kolkata" or fixed offset like "+05:30".');
            return;
        }

        const time24 = birthTimeKnown ? to24HourString(hour12, minute, period) : "12:00";

        onGenerate({
            name: trimmedName,
            gender,
            date,
            time: time24,
            birthTimeKnown,
            cityName: cityQuery.trim() || `${parsedLat.toFixed(2)}°, ${parsedLng.toFixed(2)}°`,
            lat: parsedLat,
            lng: parsedLng,
            timezone: timezone.trim(),
            nodeMode,
        });
    }

    return (
        <main className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-6 sm:py-12">
            {/* Top-right Saved Charts (signed-in only), Settings & Logout shortcut bar */}
            {((!isGuest && onOpenSavedCharts) || onOpenSettings || (!isGuest && onSignOut)) && (
                <div className="mb-4 flex w-full flex-wrap items-center justify-end gap-2">
                    {!isGuest && onOpenSavedCharts && (
                        <button
                            type="button"
                            onClick={onOpenSavedCharts}
                            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#2A2F3E] bg-[#12141B] px-3 text-xs font-medium text-[#EFECE6] transition-colors hover:border-[#C9A45C]/55 cursor-pointer"
                        >
                            <FolderHeart className="h-3.5 w-3.5 shrink-0 text-[#C9A45C]" />
                            <span>Saved Charts{savedChartsCount > 0 ? ` (${savedChartsCount})` : ""}</span>
                        </button>
                    )}
                    {onOpenSettings && (
                        <button
                            type="button"
                            onClick={onOpenSettings}
                            aria-label="Open Settings"
                            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#2A2F3E] bg-[#12141B] px-3 text-xs font-medium text-[#EFECE6] transition-colors hover:border-[#C9A45C]/55 cursor-pointer"
                        >
                            {initialProfile?.photoDataUrl ? (
                                <img
                                    src={initialProfile.photoDataUrl}
                                    alt=""
                                    className="h-5 w-5 shrink-0 rounded-full object-cover"
                                />
                            ) : (
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C9A45C]/20 font-mono text-[9.5px] font-semibold text-[#E6CB8E]">
                                    {initials}
                                </span>
                            )}
                            <Settings className="h-3.5 w-3.5 shrink-0 text-[#9BA0AD]" />
                            <span>Settings</span>
                        </button>
                    )}
                    {!isGuest && onSignOut && (
                        <button
                            type="button"
                            onClick={() => setShowLogoutConfirm(true)}
                            aria-label="Log out"
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#C95C5C]/45 bg-[#C95C5C]/12 px-3 text-xs font-medium text-[#F2A7A7] transition-colors hover:bg-[#C95C5C]/20 cursor-pointer"
                        >
                            <LogOut className="h-3.5 w-3.5 shrink-0" />
                            <span>Logout</span>
                        </button>
                    )}
                </div>
            )}

            <SectionWrapper className="w-full text-center mb-8">
                <div className="mb-4 flex justify-center">
                    <ParasharaLogo className="h-14 w-14 drop-shadow-[0_10px_20px_rgba(0,0,0,0.28)]" />
                </div>
                <h1 className="font-serif text-4xl sm:text-6xl font-semibold tracking-tight text-[#EFECE6] leading-[1.08]">
                    Parashara
                </h1>
                <p className="mx-auto mt-3 max-w-lg text-sm sm:text-base leading-relaxed text-[#9BA0AD]">
                    Classical Vedic astrology built for real clarity—understand why the present feels the way it does and what unfolds next.
                </p>

                {/* Birth Chart vs. Palm Reading Toggle */}
                <div
                    role="tablist"
                    aria-label="Choose reading type"
                    className="mx-auto mt-6 inline-grid grid-cols-2 gap-1 rounded-xl border border-[#2A2F3E] bg-[#12141B] p-1 shadow-lg shadow-black/20"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={readingMode === "birth"}
                        onClick={() => setReadingMode("birth")}
                        className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 sm:px-5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                            readingMode === "birth"
                                ? "bg-[#C9A45C] text-[#0B0C10] font-semibold"
                                : "text-[#9BA0AD] hover:text-[#EFECE6]"
                        }`}
                    >
                        <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Birth Chart</span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={readingMode === "palm"}
                        onClick={() => setReadingMode("palm")}
                        className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 sm:px-5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                            readingMode === "palm"
                                ? "bg-[#C9A45C] text-[#0B0C10] font-semibold"
                                : "text-[#9BA0AD] hover:text-[#EFECE6]"
                        }`}
                    >
                        <Hand className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Palm Reading</span>
                    </button>
                </div>
            </SectionWrapper>

            <SectionWrapper delay={0.08} className="w-full space-y-4">
                {readingMode === "palm" ? (
                    <PalmIntakeCard
                        isGuest={isGuest}
                        initialProfile={initialProfile}
                        onSwitchToSignIn={onSwitchToSignIn}
                        onReadingReady={onPalmReadingReady}
                        onBanned={onBanned}
                    />
                ) : (
                <form
                    onSubmit={handleSubmit}
                    className="rounded-2xl border border-[#262A37] bg-[#12141B]/95 p-6 sm:p-8 shadow-2xl shadow-black/40"
                    noValidate
                >
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[#222633] pb-4">
                        <div>
                            <h2 className="font-serif text-2xl font-semibold text-[#EFECE6]">
                                Birth Chart Intake
                            </h2>
                            <p className="text-xs text-[#8D93A3]">
                                {isGuest
                                    ? "Guest mode — your chart stays for this session only."
                                    : "Your chart & Q&A will save automatically to your account."}
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {hasSavedBirthDetails && (
                                <button
                                    type="button"
                                    onClick={handleFillMyDetails}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A45C]/50 bg-[#C9A45C]/12 px-3 py-1.5 text-xs font-semibold text-[#E6CB8E] hover:bg-[#C9A45C]/22 cursor-pointer"
                                >
                                    <UserCheck className="h-3.5 w-3.5" />
                                    Use My Details
                                </button>
                            )}
                            {hasAnyInput && (
                                <button
                                    type="button"
                                    onClick={handleClearForm}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E3344] bg-[#171A24] px-3 py-1.5 text-xs font-medium text-[#9BA0AD] transition-colors hover:border-[#C95C5C]/50 hover:text-[#F2A7A7] cursor-pointer"
                                >
                                    <RotateCcw className="h-3 w-3" />
                                    Clear Details
                                </button>
                            )}
                            {isGuest && onSwitchToSignIn && (
                                <button
                                    type="button"
                                    onClick={onSwitchToSignIn}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A45C]/40 bg-[#C9A45C]/10 px-3 py-1.5 text-xs font-medium text-[#E6CB8E] hover:bg-[#C9A45C]/20 cursor-pointer"
                                >
                                    <LogIn className="h-3.5 w-3.5" />
                                    Sign in to save
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="space-y-5">
                        {/* Name & Gender Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                            <div className="sm:col-span-7">
                                <label
                                    htmlFor="birth-name"
                                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#B6BBC7]"
                                >
                                    Name
                                </label>
                                <input
                                    id="birth-name"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="e.g., John Doe"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full rounded-lg border border-[#2A2F3E] bg-[#0D0F15] px-3.5 py-2.5 text-sm text-[#EFECE6] placeholder-[#5F6575] outline-none transition-colors focus:border-[#C9A45C]/70"
                                />
                            </div>
                            <div className="sm:col-span-5">
                                <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#B6BBC7]">
                                    Gender
                                </span>
                                <div
                                    role="radiogroup"
                                    aria-label="Gender"
                                    className="grid grid-cols-3 overflow-hidden rounded-lg border border-[#2A2F3E] bg-[#0D0F15] p-0.5"
                                >
                                    {["Male", "Female", "Other"].map((opt) => (
                                        <button
                                            key={opt}
                                            type="button"
                                            role="radio"
                                            aria-checked={gender === opt}
                                            onClick={() => setGender(opt)}
                                            className={`rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                                                gender === opt
                                                    ? "bg-[#C9A45C] text-[#0B0C10] font-semibold"
                                                    : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                            }`}
                                        >
                                            {opt}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Custom Calendar & Custom Time Picker Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label
                                    htmlFor="birth-date"
                                    className="mb-1.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#B6BBC7]"
                                >
                                    <Calendar className="h-3.5 w-3.5 text-[#C9A45C]" aria-hidden="true" />
                                    Date of Birth
                                </label>
                                <DatePicker
                                    id="birth-date"
                                    value={date}
                                    onChange={setDate}
                                    placeholder="Select date of birth"
                                />
                            </div>

                            <div>
                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#B6BBC7]">
                                        <Clock className="h-3.5 w-3.5 text-[#C9A45C]" aria-hidden="true" />
                                        Exact Birth Time
                                    </span>
                                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[#9BA0AD] hover:text-[#EFECE6] cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={!birthTimeKnown}
                                            onChange={(e) => setBirthTimeKnown(!e.target.checked)}
                                            className="accent-[#C9A45C]"
                                        />
                                        Don&apos;t know time
                                    </label>
                                </div>
                                {birthTimeKnown ? (
                                    <div className="grid grid-cols-3 gap-2">
                                        <TimeSelect
                                            ariaLabel="Birth hour"
                                            value={hour12}
                                            options={HOUR_OPTIONS}
                                            onChange={setHour12}
                                        />
                                        <TimeSelect
                                            ariaLabel="Birth minute"
                                            value={minute}
                                            options={MINUTE_OPTIONS}
                                            onChange={setMinute}
                                        />
                                        <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-[#2A2F3E] bg-[#0D0F15]">
                                            {["AM", "PM"].map((p) => (
                                                <button
                                                    key={p}
                                                    type="button"
                                                    onClick={() => setPeriod(p)}
                                                    className={`text-xs font-semibold transition-colors cursor-pointer ${
                                                        period === p
                                                            ? "bg-[#C9A45C] text-[#0B0C10]"
                                                            : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                                    }`}
                                                >
                                                    {p}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <p className="rounded-lg border border-[#C9A45C]/30 bg-[#C9A45C]/8 px-3 py-2.5 text-xs text-[#C5C8D1]">
                                        Using solar/noon chart. You can add exact birth time later for Lagna &amp; houses.
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Global Location Search */}
                        <div ref={dropdownRef} className="relative">
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                                <label
                                    htmlFor="birth-city"
                                    className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#B6BBC7]"
                                >
                                    <MapPin className="h-3.5 w-3.5 text-[#C9A45C]" aria-hidden="true" />
                                    Birth Location
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setManualMode((v) => !v)}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#C9A45C] hover:text-[#E6CB8E] cursor-pointer"
                                >
                                    <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                                    {manualMode ? "Hide Manual Override" : "Manual Lat / Lng / TZ"}
                                </button>
                            </div>
                            <div className="relative">
                                <input
                                    id="birth-city"
                                    type="text"
                                    autoComplete="off"
                                    placeholder="Search any city, state, or town worldwide (e.g., New Jersey, Pune, Tokyo)..."
                                    value={cityQuery}
                                    onFocus={() => setShowCityList(true)}
                                    onChange={(e) => {
                                        setCityQuery(e.target.value);
                                        setSelectedCity(null);
                                        setShowCityList(true);
                                    }}
                                    className="w-full rounded-lg border border-[#2A2F3E] bg-[#0D0F15] px-3.5 py-2.5 pr-9 text-sm text-[#EFECE6] placeholder-[#5F6575] outline-none transition-colors focus:border-[#C9A45C]/70"
                                />
                                {(searchingCity || resolvingTz) && (
                                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#C9A45C]" />
                                )}
                            </div>

                            {showCityList && (
                                <ul
                                    className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-[#2D3242] bg-[#141720] py-1 shadow-2xl shadow-black/70"
                                    role="listbox"
                                >
                                    {cityResults.length === 0 && !searchingCity ? (
                                        <li className="px-3.5 py-3 text-xs text-[#8D93A3]">
                                            No matches found. Try a broader place name or use Manual Lat / Lng / TZ.
                                        </li>
                                    ) : (
                                        cityResults.map((city) => (
                                            <li key={city.id}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectCity(city)}
                                                    className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-sm transition-colors hover:bg-[#1E222E] cursor-pointer"
                                                >
                                                    <span className="truncate">
                                                        <span className="font-medium text-[#EFECE6]">{city.name}</span>
                                                        <span className="text-xs text-[#8D93A3]">
                                                            {city.region && city.region !== city.name ? `, ${city.region}` : ""}
                                                            {city.country ? `, ${city.country}` : ""}
                                                        </span>
                                                    </span>
                                                    <span className="shrink-0 font-mono text-[10px] text-[#C9A45C]">
                                                        {city.timezone || city.source}
                                                    </span>
                                                </button>
                                            </li>
                                        ))
                                    )}
                                    <li className="border-t border-[#222633] px-3.5 py-1.5 font-mono text-[9.5px] text-[#6E7485]">
                                        {searchSource === "online"
                                            ? "Powered by free open-source Open-Meteo & OpenStreetMap (no API key required)"
                                            : "Offline fallback list shown · Type 2+ letters for global search"}
                                    </li>
                                </ul>
                            )}

                            {selectedCity && !manualMode && (
                                <p className="mt-1.5 font-mono text-[11px] text-[#8E95A6]">
                                    {Math.abs(selectedCity.lat).toFixed(4)}°{selectedCity.lat >= 0 ? "N" : "S"},{" "}
                                    {Math.abs(selectedCity.lng).toFixed(4)}°{selectedCity.lng >= 0 ? "E" : "W"} ·{" "}
                                    {resolvingTz ? "Resolving timezone..." : timezone}
                                </p>
                            )}
                        </div>

                        {/* Manual Coordinates & Timezone Override */}
                        {manualMode && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-[#2A2F3E] bg-[#0D0F15]/80 p-4">
                                <div>
                                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                        Latitude (°N+)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.0001"
                                        value={lat}
                                        onChange={(e) => setLat(e.target.value)}
                                        className="w-full rounded-lg border border-[#2A2F3E] bg-[#12141B] px-3 py-2 font-mono text-xs text-[#EFECE6] outline-none focus:border-[#C9A45C]/70"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                        Longitude (°E+)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.0001"
                                        value={lng}
                                        onChange={(e) => setLng(e.target.value)}
                                        className="w-full rounded-lg border border-[#2A2F3E] bg-[#12141B] px-3 py-2 font-mono text-xs text-[#EFECE6] outline-none focus:border-[#C9A45C]/70"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                        IANA Timezone
                                    </label>
                                    <TimeSelect
                                        ariaLabel="Timezone"
                                        align="left"
                                        value={timezone}
                                        options={
                                            COMMON_TIMEZONES.includes(timezone)
                                                ? COMMON_TIMEZONES
                                                : [timezone, ...COMMON_TIMEZONES]
                                        }
                                        onChange={setTimezone}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Lunar Node Preference with Helpful Tooltips */}
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#222633] bg-[#0F1117] px-4 py-2.5">
                            <span className="inline-flex items-center gap-1.5 text-xs text-[#9BA0AD]">
                                Rahu / Ketu Calculation
                                <Tooltip
                                    title="Mean vs. True Node"
                                    align="left"
                                    content="Mean Node uses the smooth averaged lunar orbit (traditional Vedic standard). True Node includes short-term wobble; they usually differ by less than 1.5°."
                                />
                            </span>
                            <div className="flex items-center gap-1 rounded-lg border border-[#2A2F3E] bg-[#141720] p-0.5">
                                <Tooltip
                                    title="Mean Node"
                                    content="Smoothed average path of Rahu & Ketu. Used as the standard default in classical Indian ephemerides and most Jyotisha software."
                                >
                                    <button
                                        type="button"
                                        onClick={() => setNodeMode("mean")}
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                            nodeMode === "mean"
                                                ? "bg-[#C9A45C] text-[#0B0C10]"
                                                : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                        }`}
                                    >
                                        Mean Node
                                    </button>
                                </Tooltip>
                                <Tooltip
                                    title="True Node"
                                    align="right"
                                    content="Instantaneous oscillating position of Rahu & Ketu using lunar orbital perturbation terms (Meeus Ch. 47)."
                                >
                                    <button
                                        type="button"
                                        onClick={() => setNodeMode("true")}
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                            nodeMode === "true"
                                                ? "bg-[#C9A45C] text-[#0B0C10]"
                                                : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                        }`}
                                    >
                                        True Node
                                    </button>
                                </Tooltip>
                            </div>
                        </div>

                        {error && (
                            <p
                                className="rounded-lg border border-[#C95C5C]/45 bg-[#C95C5C]/12 px-3.5 py-2.5 text-xs text-[#F2A7A7]"
                                role="alert"
                            >
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            className="w-full rounded-xl bg-gradient-to-r from-[#C9A45C] to-[#D9B973] px-5 py-3.5 text-sm font-semibold tracking-wide text-[#0B0C10] shadow-lg shadow-[#C9A45C]/15 transition-transform hover:brightness-105 active:scale-[0.99] cursor-pointer"
                        >
                            Generate Kundli &amp; Shastra Report
                        </button>
                    </div>
                </form>
                )}

                <p className="text-center font-mono text-[10.5px] text-[#6E7485]">
                    {readingMode === "palm"
                        ? "Hast Rekha Shastra · Palm Verification · Gemini Vision"
                        : "VSOP87 Ephemeris · Lahiri Chitrapaksha · Classical Shastra"}
                </p>
            </SectionWrapper>

            {/* Logout Confirmation Modal */}
            <AnimatePresence>
                {showLogoutConfirm && (
                    <motion.div
                        key="logout-modal-backdrop"
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
                        initial={shouldReduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        onClick={() => setShowLogoutConfirm(false)}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="logout-confirm-title"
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
                                        <LogOut className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <h2
                                            id="logout-confirm-title"
                                            className="font-serif text-xl font-semibold text-[#EFECE6]"
                                        >
                                            Log Out?
                                        </h2>
                                        <p className="text-xs text-[#9BA0AD]">
                                            Your saved charts remain safely synced to your account.
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowLogoutConfirm(false)}
                                    aria-label="Close confirmation dialog"
                                    className="rounded-lg p-1 text-[#8D93A3] transition-colors hover:bg-[#1E222E] hover:text-[#EFECE6] cursor-pointer"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <p className="text-xs sm:text-sm leading-relaxed text-[#B8BDC9]">
                                You will be returned to the sign-in screen. Sign back in anytime to access your saved birth details, charts, and Q&amp;A history.
                            </p>

                            <div className="flex items-center justify-end gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setShowLogoutConfirm(false)}
                                    className="inline-flex h-9 items-center justify-center rounded-lg border border-[#323748] bg-[#171A24] px-4 text-xs sm:text-sm font-medium text-[#EFECE6] transition-colors hover:bg-[#222636] cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowLogoutConfirm(false);
                                        onSignOut();
                                    }}
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#C95C5C]/55 bg-[#C95C5C] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:brightness-110 cursor-pointer"
                                >
                                    <LogOut className="h-3.5 w-3.5" />
                                    Log Out
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </main>
    );
}
