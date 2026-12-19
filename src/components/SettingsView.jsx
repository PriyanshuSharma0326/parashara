import { useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    Camera,
    Check,
    LogIn,
    LogOut,
    Monitor,
    Moon,
    Smartphone,
    Sun,
    Tablet,
    Trash2,
    Loader2,
    X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { APP_COLOR_FAMILIES, findAccentSwatch } from "@/constants/themes";
import { COMMON_TIMEZONES, searchCities } from "@/constants/cities";
import { isValidTimezone } from "@/engine/timezone";
import { resolveTimezoneForCoordinates, searchLocationsOnline } from "@/lib/geocoding";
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
    h = period === "AM" ? (h === 12 ? 0 : h) : h === 12 ? 12 : h + 12;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function resizeImageToDataUrl(file, maxSize = 256) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                const canvas = document.createElement("canvas");
                const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
                const w = Math.max(1, Math.round(img.width * scale));
                const h = Math.max(1, Math.round(img.height * scale));
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, w, h);
                resolve(canvas.toDataURL("image/jpeg", 0.85));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

export default function SettingsView({
    user,
    isGuest,
    profile,
    chart,
    themeSettings,
    onBack,
    onUpdateProfile,
    onSaveBirthDetails,
    onUpdateTheme,
    onSignOut,
    onSwitchToSignIn,
}) {
    const savedDetails = profile?.birthDetails;
    const initialInput = savedDetails?.date
        ? savedDetails
        : chart?.input ?? {
              name: profile?.name || "",
              gender: profile?.gender || "Male",
              date: "",
              time: "09:30",
              birthTimeKnown: true,
              cityName: "",
              lat: 28.6139,
              lng: 77.209,
              timezone: "Asia/Kolkata",
              nodeMode: "mean",
          };

    const initialTime = to12HourParts(initialInput.time);
    const [name, setName] = useState(profile?.name || initialInput.name || "");
    const [gender, setGender] = useState(initialInput.gender || profile?.gender || "Male");
    const [date, setDate] = useState(initialInput.date || "");
    const [birthTimeKnown, setBirthTimeKnown] = useState(initialInput.birthTimeKnown !== false);
    const [hour12, setHour12] = useState(initialTime.hour);
    const [minute, setMinute] = useState(initialTime.minute);
    const [period, setPeriod] = useState(initialTime.period);
    const [cityQuery, setCityQuery] = useState(initialInput.cityName || "");
    const [lat, setLat] = useState(String(initialInput.lat));
    const [lng, setLng] = useState(String(initialInput.lng));
    const [timezone, setTimezone] = useState(initialInput.timezone || "Asia/Kolkata");
    const [nodeMode, setNodeMode] = useState(initialInput.nodeMode || "mean");

    const [cityResults, setCityResults] = useState([]);
    const [showCityList, setShowCityList] = useState(false);
    const [searchingCity, setSearchingCity] = useState(false);
    const [savedMsg, setSavedMsg] = useState("");
    const [error, setError] = useState("");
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

    const fileInputRef = useRef(null);
    const cityDropdownRef = useRef(null);

    const activeAccent = findAccentSwatch(themeSettings.accentId);
    const initials = (profile?.name || name || "U")
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

    useEffect(() => {
        function handleOutside(e) {
            if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target)) {
                setShowCityList(false);
            }
        }
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    useEffect(() => {
        if (!showCityList) return;
        const q = cityQuery.trim();
        if (q.length < 2) {
            setCityResults(searchCities(q, 6).map((c) => ({ ...c, displayLabel: `${c.name}, ${c.region}, ${c.country}` })));
            return;
        }
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            setSearchingCity(true);
            try {
                const { results } = await searchLocationsOnline(q, controller.signal);
                setCityResults(results);
            } catch {
                // ignore abort
            } finally {
                if (!controller.signal.aborted) setSearchingCity(false);
            }
        }, 280);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [cityQuery, showCityList]);

    async function handleAvatarUpload(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const dataUrl = await resizeImageToDataUrl(file, 256);
            onUpdateProfile({ photoDataUrl: dataUrl });
        } catch {
            setError("Could not read that image file. Try a PNG or JPG image.");
        }
    }

    async function handleSelectCity(city) {
        setCityQuery(city.displayLabel || `${city.name}, ${city.region}, ${city.country}`);
        setLat(String(city.lat));
        setLng(String(city.lng));
        setShowCityList(false);
        if (city.timezone && isValidTimezone(city.timezone)) {
            setTimezone(city.timezone);
        } else {
            const tz = await resolveTimezoneForCoordinates(city.lat, city.lng);
            setTimezone(tz);
        }
    }

    function handleSaveBirthDetails(e) {
        e.preventDefault();
        setError("");
        setSavedMsg("");

        if (!date) {
            setError("Please select a valid date of birth.");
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
        if (!isValidTimezone(timezone)) {
            setError("Please enter a valid IANA timezone or UTC offset.");
            return;
        }

        const updatedDetails = {
            name: name.trim() || "User",
            gender,
            date,
            time: birthTimeKnown ? to24HourString(hour12, minute, period) : "12:00",
            birthTimeKnown,
            cityName: cityQuery.trim() || `${parsedLat.toFixed(2)}°, ${parsedLng.toFixed(2)}°`,
            lat: parsedLat,
            lng: parsedLng,
            timezone: timezone.trim(),
            nodeMode,
        };

        onSaveBirthDetails(updatedDetails);
        setSavedMsg(
            isGuest
                ? "Birth details saved for this session."
                : "Birth details saved to your account."
        );
        setTimeout(() => setSavedMsg(""), 3500);
    }

    return (
        <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
            {/* Top Navigation Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#2A2F3E] bg-[#12141B] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#EFECE6] transition-colors hover:border-[#C9A45C]/55 cursor-pointer"
                >
                    <ArrowLeft className="h-4 w-4 text-[#C9A45C]" />
                    Back to Intake
                </button>
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#EFECE6]">
                    Settings
                </h1>
            </div>

            {/* MedTrack-Inspired Profile Header Card */}
            <SectionWrapper>
                <div className="rounded-2xl border border-[#252935] bg-[#12141B] p-5 sm:p-6 shadow-xl shadow-black/25 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-4 min-w-0">
                            <div className="relative group shrink-0">
                                {profile?.photoDataUrl ? (
                                    <img
                                        src={profile.photoDataUrl}
                                        alt={profile.name || "Profile"}
                                        className="h-16 w-16 shrink-0 rounded-full object-cover border-2 border-[#C9A45C]/60"
                                    />
                                ) : (
                                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#C9A45C]/50 bg-[#C9A45C]/15 font-serif text-2xl font-semibold text-[#E6CB8E]">
                                        {initials}
                                    </div>
                                )}
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    aria-label="Upload profile photo"
                                    className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-[#2A2F3E] bg-[#171A24] text-[#E6CB8E] shadow hover:bg-[#C9A45C] hover:text-[#0B0C10] transition-colors cursor-pointer"
                                >
                                    <Camera className="h-3.5 w-3.5" />
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handleAvatarUpload}
                                    className="hidden"
                                />
                            </div>

                            <div className="min-w-0 flex-1">
                                <h2 className="font-serif text-2xl font-semibold text-[#EFECE6] leading-tight">
                                    {profile?.name || name || "Guest"}
                                </h2>
                                <p className="mt-0.5 text-xs text-[#9BA0AD] truncate sm:whitespace-normal sm:break-words">
                                    {isGuest
                                        ? "Guest session · Not saved after refresh"
                                        : `Synced to account · ${user?.email || "Google Account"}`}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {profile?.photoDataUrl && (
                                <button
                                    type="button"
                                    onClick={() => onUpdateProfile({ photoDataUrl: "" })}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#323748] bg-[#171A24] px-3 py-2 text-xs text-[#9BA0AD] hover:text-[#F2A7A7] cursor-pointer"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Remove photo
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A45C]/45 bg-[#C9A45C]/12 px-3.5 py-2 text-xs font-medium text-[#E6CB8E] hover:bg-[#C9A45C]/20 cursor-pointer"
                            >
                                <Camera className="h-3.5 w-3.5" />
                                Change Photo
                            </button>
                        </div>
                    </div>

                    {chart && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-[#222633] pt-4">
                            <div>
                                <p className="font-mono text-[10px] uppercase tracking-wider text-[#8D93A3]">Lagna</p>
                                <p className="text-sm font-semibold text-[#EFECE6]">
                                    {chart.ascendant.rashi.name} {chart.ascendant.dms.shortFormatted}
                                </p>
                            </div>
                            <div>
                                <p className="font-mono text-[10px] uppercase tracking-wider text-[#8D93A3]">Moon Rashi</p>
                                <p className="text-sm font-semibold text-[#EFECE6]">{chart.planets.Moon.rashi.name}</p>
                            </div>
                            <div>
                                <p className="font-mono text-[10px] uppercase tracking-wider text-[#8D93A3]">Nakshatra</p>
                                <p className="text-sm font-semibold text-[#EFECE6]">
                                    {chart.planets.Moon.nakshatra.name} (P{chart.planets.Moon.pada})
                                </p>
                            </div>
                            <div>
                                <p className="font-mono text-[10px] uppercase tracking-wider text-[#8D93A3]">Active Dasha</p>
                                <p className="text-sm font-semibold text-[#E6CB8E]">
                                    {chart.dasha.currentMahadasha?.lord ?? "—"} / {chart.dasha.currentAntardasha?.lord ?? "—"}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </SectionWrapper>

            {/* 3-Column MedTrack-Inspired Cards Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
                {/* 1. Profile & Birth Details Card */}
                <SectionWrapper delay={0.05} className="lg:col-span-1 rounded-2xl border border-[#252935] bg-[#12141B] p-5 space-y-4">
                    <h3 className="font-serif text-xl font-semibold text-[#EFECE6]">
                        Profile &amp; Birth Details
                    </h3>
                    <form onSubmit={handleSaveBirthDetails} className="space-y-3.5">
                        <div>
                            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                Name
                            </label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g., John Doe"
                                className="w-full rounded-lg border border-[#2A2F3E] bg-[#0D0F15] px-3 py-2 text-sm text-[#EFECE6] outline-none focus:border-[#C9A45C]/70"
                            />
                        </div>

                        <div>
                            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                Gender
                            </span>
                            <div className="grid grid-cols-3 rounded-lg border border-[#2A2F3E] bg-[#0D0F15] p-0.5">
                                {["Male", "Female", "Other"].map((opt) => (
                                    <button
                                        key={opt}
                                        type="button"
                                        onClick={() => setGender(opt)}
                                        className={`rounded-md py-1.5 text-xs font-medium cursor-pointer ${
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

                        <div>
                            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                Date of Birth
                            </span>
                            <DatePicker value={date} onChange={setDate} />
                        </div>

                        <div>
                            <div className="mb-1 flex items-center justify-between gap-2">
                                <span className="block font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                    Exact Birth Time
                                </span>
                                <label className="inline-flex items-center gap-1.5 text-[10.5px] text-[#9BA0AD] cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={!birthTimeKnown}
                                        onChange={(e) => setBirthTimeKnown(!e.target.checked)}
                                        className="accent-[#C9A45C]"
                                    />
                                    Unknown
                                </label>
                            </div>
                            {birthTimeKnown ? (
                                <div className="grid grid-cols-3 gap-1.5">
                                    <TimeSelect ariaLabel="Hour" value={hour12} options={HOUR_OPTIONS} onChange={setHour12} />
                                    <TimeSelect ariaLabel="Minute" value={minute} options={MINUTE_OPTIONS} onChange={setMinute} />
                                    <div className="grid grid-cols-2 rounded-lg border border-[#2A2F3E] bg-[#0D0F15] overflow-hidden">
                                        {["AM", "PM"].map((p) => (
                                            <button
                                                key={p}
                                                type="button"
                                                onClick={() => setPeriod(p)}
                                                className={`text-xs font-semibold cursor-pointer ${
                                                    period === p
                                                        ? "bg-[#C9A45C] text-[#0B0C10]"
                                                        : "text-[#9BA0AD]"
                                                }`}
                                            >
                                                {p}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <p className="rounded-lg border border-[#2A2F3E] bg-[#0D0F15] px-3 py-2 text-[11px] text-[#8D93A3]">
                                    Saved as unknown time (noon solar baseline).
                                </p>
                            )}
                        </div>

                        <div ref={cityDropdownRef} className="relative">
                            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#9BA0AD]">
                                Birth Location
                            </span>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={cityQuery}
                                    onFocus={() => setShowCityList(true)}
                                    onChange={(e) => {
                                        setCityQuery(e.target.value);
                                        setShowCityList(true);
                                    }}
                                    placeholder="Search city or state..."
                                    className="w-full rounded-lg border border-[#2A2F3E] bg-[#0D0F15] px-3 py-2 pr-8 text-xs text-[#EFECE6] outline-none focus:border-[#C9A45C]/70"
                                />
                                {searchingCity && (
                                    <Loader2 className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#C9A45C]" />
                                )}
                            </div>
                            {showCityList && cityResults.length > 0 && (
                                <ul className="absolute z-30 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-[#2D3242] bg-[#141720] py-1 shadow-xl">
                                    {cityResults.map((c) => (
                                        <li key={c.id}>
                                            <button
                                                type="button"
                                                onClick={() => handleSelectCity(c)}
                                                className="w-full px-3 py-1.5 text-left text-xs text-[#EFECE6] hover:bg-[#1E222E] cursor-pointer"
                                            >
                                                {c.displayLabel || `${c.name}, ${c.country}`}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <div className="grid grid-cols-1 gap-3">
                            <div>
                                <label className="mb-1 block font-mono text-[9.5px] uppercase text-[#8D93A3]">
                                    Timezone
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
                            <div>
                                <label className="mb-1 inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase text-[#8D93A3]">
                                    Node Mode
                                    <Tooltip
                                        title="Mean vs. True Node"
                                        align="left"
                                        content="Mean Node uses the smooth averaged lunar orbit (traditional Vedic standard). True Node includes short-term wobble; they usually differ by less than 1.5°."
                                    />
                                </label>
                                <div className="grid grid-cols-2 rounded-lg border border-[#2A2F3E] bg-[#0D0F15] p-0.5">
                                    {["mean", "true"].map((nm) => (
                                        <button
                                            key={nm}
                                            type="button"
                                            onClick={() => setNodeMode(nm)}
                                            className={`rounded py-1.5 text-[11px] capitalize cursor-pointer ${
                                                nodeMode === nm
                                                    ? "bg-[#C9A45C] text-[#0B0C10] font-semibold"
                                                    : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                            }`}
                                        >
                                            {nm}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {error && <p className="text-xs text-[#F2A7A7]">{error}</p>}
                        {savedMsg && <p className="text-xs text-[#74D0A4]">{savedMsg}</p>}

                        <button
                            type="submit"
                            className="w-full rounded-xl bg-gradient-to-r from-[#C9A45C] to-[#D9B973] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0B0C10] hover:brightness-105 cursor-pointer"
                        >
                            Save Birth Details
                        </button>
                    </form>
                </SectionWrapper>

                {/* 2. MedTrack-Style Appearance & App Color Card */}
                <SectionWrapper delay={0.1} className="lg:col-span-1 rounded-2xl border border-[#252935] bg-[#12141B] p-5 space-y-5">
                    <div>
                        <h3 className="font-serif text-xl font-semibold text-[#EFECE6]">
                            Appearance
                        </h3>
                        <p className="mt-0.5 text-xs text-[#9BA0AD]">
                            Choose your reading theme and accent color.
                        </p>
                    </div>

                    {/* Auto / Light / Dark Mode Switcher */}
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#2A2F3E] bg-[#0D0F15] p-1">
                        {[
                            { id: "auto", label: "Auto", Icon: Monitor },
                            { id: "light", label: "Light", Icon: Sun },
                            { id: "dark", label: "Dark", Icon: Moon },
                        ].map(({ id, label, Icon }) => {
                            const active = themeSettings.mode === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => onUpdateTheme({ mode: id })}
                                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
                                        active
                                            ? "bg-[#C9A45C] text-[#0B0C10] font-semibold"
                                            : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                    }`}
                                >
                                    {id === "auto" ? (
                                        <>
                                            <Smartphone className="h-3.5 w-3.5 sm:hidden" aria-hidden="true" />
                                            <Tablet className="hidden h-3.5 w-3.5 sm:block lg:hidden" aria-hidden="true" />
                                            <Monitor className="hidden h-3.5 w-3.5 lg:block" aria-hidden="true" />
                                        </>
                                    ) : (
                                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                    )}
                                    {label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Grouped App Color Swatches (MedTrack Style!) */}
                    <div className="space-y-3">
                        <p className="text-xs font-medium text-[#EFECE6]">
                            App color · <span className="text-[#E6CB8E]">{activeAccent.label}</span>
                        </p>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
                            {APP_COLOR_FAMILIES.map((group) => (
                                <div key={group.family} className="space-y-1.5">
                                    <span className="block text-[11px] text-[#9BA0AD]">
                                        {group.family}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        {group.swatches.map((swatch) => {
                                            const selected = themeSettings.accentId === swatch.id;
                                            return (
                                                <button
                                                    key={swatch.id}
                                                    type="button"
                                                    onClick={() => onUpdateTheme({ accentId: swatch.id })}
                                                    aria-label={`${swatch.label} (${group.family})`}
                                                    title={swatch.label}
                                                    style={{ backgroundColor: swatch.primary }}
                                                    className={`relative flex h-7 w-7 items-center justify-center rounded-full transition-transform hover:scale-110 cursor-pointer ${
                                                        selected
                                                            ? "ring-2 ring-offset-2 ring-offset-[#12141B] ring-[#EFECE6]"
                                                            : ""
                                                    }`}
                                                >
                                                    {selected && (
                                                        <Check
                                                            className="h-3.5 w-3.5 stroke-[3]"
                                                            style={{ color: swatch.textOnAccent }}
                                                        />
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </SectionWrapper>

                {/* 3. Account Card */}
                <SectionWrapper delay={0.14} className="lg:col-span-1 rounded-2xl border border-[#252935] bg-[#12141B] p-5 space-y-4">
                    <h3 className="font-serif text-xl font-semibold text-[#EFECE6]">
                        Account
                    </h3>
                    <p className="text-xs leading-relaxed text-[#9BA0AD]">
                        {isGuest
                            ? "You are currently using Guest mode. Sign in with Google or Email to save your chart, questions, and theme settings across devices."
                            : "Your profile, birth chart, Q&A threads, and appearance settings sync automatically to your Firebase account."}
                    </p>

                    <div className="space-y-2.5 pt-1">
                        {isGuest ? (
                            <button
                                type="button"
                                onClick={onSwitchToSignIn}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C9A45C] to-[#D9B973] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0B0C10] hover:brightness-105 cursor-pointer"
                            >
                                <LogIn className="h-4 w-4" />
                                Sign In to Save Data
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setShowLogoutConfirm(true)}
                                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#C95C5C]/45 bg-[#C95C5C]/12 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#F2A7A7] hover:bg-[#C95C5C]/20 cursor-pointer"
                            >
                                <LogOut className="h-4 w-4" />
                                Sign Out
                            </button>
                        )}
                    </div>
                </SectionWrapper>
            </div>

            {/* Sign Out Confirmation Modal */}
            <AnimatePresence>
                {showLogoutConfirm && (
                    <motion.div
                        key="settings-logout-modal-backdrop"
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
                        initial={shouldReduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        onClick={() => setShowLogoutConfirm(false)}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="settings-logout-confirm-title"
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
                                            id="settings-logout-confirm-title"
                                            className="font-serif text-xl font-semibold text-[#EFECE6]"
                                        >
                                            Sign Out?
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
                                    Sign Out
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </main>
    );
}
