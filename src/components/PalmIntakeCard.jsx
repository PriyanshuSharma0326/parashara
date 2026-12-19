import { useEffect, useRef, useState } from "react";
import {
    AlertTriangle,
    Camera,
    Hand,
    Loader2,
    RefreshCw,
    RotateCcw,
    ShieldCheck,
    Sparkles,
    SwitchCamera,
    Upload,
    UserCheck,
    X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { analyzePalmImage, compressPalmImage } from "@/lib/palmService";

const PALM_LOADING_STEPS = [
    "Scanning image safety & moderation…",
    "Verifying open right palm orientation…",
    "Tracing Life, Head & Heart lines…",
    "Examining Fate & Sun lines plus major mounts…",
    "Drafting your Hast Rekha Shastra reading…",
];

export default function PalmIntakeCard({
    isGuest = true,
    initialProfile = null,
    onSwitchToSignIn,
    onReadingReady,
    onBanned,
}) {
    const [name, setName] = useState("");
    const [gender, setGender] = useState("Male");
    const [previewUrl, setPreviewUrl] = useState("");
    const [compressed, setCompressed] = useState(null);
    const [thumbUrl, setThumbUrl] = useState("");
    const [dragActive, setDragActive] = useState(false);

    const [cameraOpen, setCameraOpen] = useState(false);
    const [facingMode, setFacingMode] = useState("environment");
    const [cameraError, setCameraError] = useState("");

    const [analyzing, setAnalyzing] = useState(false);
    const [loadingIdx, setLoadingIdx] = useState(0);
    const [warning, setWarning] = useState(null); // { type: "wrong_hand" | "invalid_image" | "unclear_hand" | "error", message }

    const fileInputRef = useRef(null);
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const shouldReduceMotion = useReducedMotion();

    const hasSavedName = Boolean(initialProfile?.name);

    // Stop camera cleanly on unmount or close
    function stopCamera() {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
    }

    useEffect(() => {
        return () => stopCamera();
    }, []);

    useEffect(() => {
        if (!analyzing) return;
        setLoadingIdx(0);
        const timer = setInterval(() => {
            setLoadingIdx((prev) => (prev >= PALM_LOADING_STEPS.length - 1 ? prev : prev + 1));
        }, 1200);
        return () => clearInterval(timer);
    }, [analyzing]);

    async function startCamera(nextFacing = facingMode) {
        setCameraError("");
        setWarning(null);
        stopCamera();

        if (!navigator.mediaDevices?.getUserMedia) {
            setCameraError("Camera access is not supported in this browser. Please upload a photo instead.");
            return;
        }

        try {
            setCameraOpen(true);
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: nextFacing, width: { ideal: 1280 }, height: { ideal: 960 } },
                audio: false,
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play().catch(() => {});
            }
        } catch (err) {
            setCameraOpen(false);
            setCameraError(
                err?.name === "NotAllowedError"
                    ? "Camera permission was denied. Allow camera access in your browser settings or upload a photo."
                    : "Could not open your camera. Please upload a palm photo instead."
            );
        }
    }

    function handleCloseCamera() {
        stopCamera();
        setCameraOpen(false);
    }

    function handleFlipCamera() {
        const next = facingMode === "environment" ? "user" : "environment";
        setFacingMode(next);
        startCamera(next);
    }

    async function loadSelectedSource(source) {
        setWarning(null);
        setCameraError("");
        try {
            const full = await compressPalmImage(source, { maxSize: 1024, quality: 0.84 });
            const thumb = await compressPalmImage(full.dataUrl, { maxSize: 260, quality: 0.72 });
            setPreviewUrl(full.dataUrl);
            setCompressed(full);
            setThumbUrl(thumb.dataUrl);
        } catch {
            setWarning({
                type: "error",
                message: "Could not process that image. Please try a standard JPG, PNG, or WebP photo.",
            });
        }
    }

    async function handleCapturePhoto() {
        const video = videoRef.current;
        if (!video || !video.videoWidth) return;
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        // Capture un-mirrored true orientation so right-palm anatomy matches accurately
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        handleCloseCamera();
        await loadSelectedSource(dataUrl);
    }

    function handleFileChange(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        loadSelectedSource(file);
        e.target.value = "";
    }

    function handleDrop(e) {
        e.preventDefault();
        setDragActive(false);
        const file = e.dataTransfer?.files?.[0];
        if (!file) return;
        loadSelectedSource(file);
    }

    function handleClearPhoto() {
        setPreviewUrl("");
        setCompressed(null);
        setThumbUrl("");
        setWarning(null);
    }

    function handleUseMyDetails() {
        if (!initialProfile) return;
        if (initialProfile.name) setName(initialProfile.name);
        if (initialProfile.gender) setGender(initialProfile.gender);
    }

    async function handleAnalyze(e) {
        e.preventDefault();
        if (!compressed) {
            setWarning({
                type: "invalid_image",
                message: "Please upload or capture a clear photo of your right palm first.",
            });
            return;
        }

        setWarning(null);
        setAnalyzing(true);

        const result = await analyzePalmImage({
            imageBase64: compressed.base64,
            mimeType: compressed.mimeType,
            gender,
        });

        setAnalyzing(false);

        if (result.status === "banned") {
            onBanned?.({
                reason: result.reason,
                bannedAt: result.bannedAt,
            });
            return;
        }

        if (result.status === "wrong_hand") {
            setWarning({
                type: "wrong_hand",
                message:
                    result.message ||
                    "It looks like you uploaded your left palm. Please upload or capture your right palm instead.",
            });
            return;
        }

        if (result.status === "invalid_image" || result.status === "unclear_hand") {
            setWarning({
                type: result.status,
                message: result.message,
            });
            return;
        }

        if (result.status !== "ok") {
            setWarning({
                type: "error",
                message: result.message || "Could not complete your palm reading. Please try again.",
            });
            return;
        }

        onReadingReady?.({
            input: {
                name: name.trim() || "Guest",
                gender,
                capturedAt: new Date().toISOString(),
            },
            thumbnailDataUrl: thumbUrl,
            overviewMeta: result.overviewMeta,
            domains: result.domains,
        });
    }

    if (analyzing) {
        const progress = Math.min(100, Math.round(((loadingIdx + 1) / PALM_LOADING_STEPS.length) * 100));
        return (
            <div
                className="rounded-2xl border border-[#262A37] bg-[#12141B]/95 px-6 py-14 text-center shadow-2xl shadow-black/40"
                role="status"
                aria-live="polite"
            >
                <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center">
                    <motion.svg
                        viewBox="0 0 120 120"
                        className="h-full w-full"
                        animate={shouldReduceMotion ? undefined : { rotate: 360 }}
                        transition={{ duration: 16, ease: "linear", repeat: Infinity }}
                        aria-hidden="true"
                    >
                        <circle
                            cx="60"
                            cy="60"
                            r="54"
                            fill="none"
                            stroke="var(--accent)"
                            strokeOpacity="0.28"
                            strokeWidth="1"
                            strokeDasharray="4 5"
                        />
                        <rect
                            x="26"
                            y="26"
                            width="68"
                            height="68"
                            fill="none"
                            stroke="var(--accent)"
                            strokeOpacity="0.5"
                            strokeWidth="1"
                        />
                        <rect
                            x="26"
                            y="26"
                            width="68"
                            height="68"
                            fill="none"
                            stroke="var(--accent)"
                            strokeOpacity="0.8"
                            strokeWidth="1.2"
                            transform="rotate(45 60 60)"
                        />
                        <circle cx="60" cy="6" r="2.8" fill="var(--accent-light)" />
                    </motion.svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#C9A45C]/40 bg-[#12141B] text-[#E6CB8E] shadow-lg">
                            <Hand className="h-5 w-5" aria-hidden="true" />
                        </div>
                    </div>
                </div>

                <p className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#C9A45C]">
                    Hast Rekha Analysis
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#EFECE6]">
                    {name.trim() ? `Reading ${name.trim()}'s Right Palm` : "Reading Your Right Palm"}
                </h2>
                <div className="mt-3 flex h-10 items-center justify-center">
                    <AnimatePresence mode="wait">
                        <motion.p
                            key={loadingIdx}
                            initial={shouldReduceMotion ? false : { opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -5 }}
                            transition={{ duration: 0.2 }}
                            className="text-sm text-[#B8BDC9]"
                        >
                            {PALM_LOADING_STEPS[loadingIdx]}
                        </motion.p>
                    </AnimatePresence>
                </div>

                <div className="mx-auto mt-3 w-full max-w-xs">
                    <div className="h-1.5 w-full overflow-hidden rounded-full border border-[#252935] bg-[#0D0F15]">
                        <motion.div
                            className="h-full rounded-full bg-gradient-to-r from-[#C9A45C] to-[#F0D696]"
                            initial={{ width: "12%" }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.45, ease: "easeOut" }}
                        />
                    </div>
                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#7D8394]">
                        <span className="inline-flex items-center gap-1 text-[#C9A45C]">
                            <Sparkles className="h-3 w-3" />
                            Right Palm Verification
                        </span>
                        <span className="tabular-nums">{progress}%</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <form
            onSubmit={handleAnalyze}
            className="rounded-2xl border border-[#262A37] bg-[#12141B]/95 p-6 sm:p-8 shadow-2xl shadow-black/40 space-y-5"
            noValidate
        >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#222633] pb-4">
                <div>
                    <h2 className="font-serif text-2xl font-semibold text-[#EFECE6]">
                        Palm Reading
                    </h2>
                    <p className="mt-0.5 text-xs text-[#8D93A3]">
                        {isGuest
                            ? "Guest mode — upload or capture your right palm for this session."
                            : "Your palm reading & Q&A will save automatically to your account."}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {hasSavedName && (
                        <button
                            type="button"
                            onClick={handleUseMyDetails}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A45C]/45 bg-[#C9A45C]/12 px-3 py-1.5 text-xs font-medium text-[#E6CB8E] transition-colors hover:bg-[#C9A45C]/20 cursor-pointer"
                        >
                            <UserCheck className="h-3.5 w-3.5" />
                            Use My Details
                        </button>
                    )}
                    {isGuest && onSwitchToSignIn && (
                        <button
                            type="button"
                            onClick={onSwitchToSignIn}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A45C]/45 bg-[#C9A45C]/10 px-3 py-1.5 text-xs font-medium text-[#E6CB8E] hover:bg-[#C9A45C]/20 cursor-pointer"
                        >
                            Sign in to save
                        </button>
                    )}
                </div>
            </div>

            {/* Name & Gender */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label
                        htmlFor="palm-name"
                        className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-wider text-[#9BA0AD]"
                    >
                        Name <span className="normal-case text-[#6E7485]">(optional)</span>
                    </label>
                    <input
                        id="palm-name"
                        type="text"
                        placeholder="e.g., John Doe"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-lg border border-[#2A2F3E] bg-[#0D0F15] px-3.5 py-2.5 text-sm text-[#EFECE6] placeholder-[#5F6575] outline-none focus:border-[#C9A45C]/70"
                    />
                </div>
                <div>
                    <span className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-wider text-[#9BA0AD]">
                        Gender
                    </span>
                    <div className="grid grid-cols-3 rounded-lg border border-[#2A2F3E] bg-[#0D0F15] p-0.5">
                        {["Male", "Female", "Other"].map((g) => (
                            <button
                                key={g}
                                type="button"
                                onClick={() => setGender(g)}
                                className={`rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                                    gender === g
                                        ? "bg-[#C9A45C] text-[#0B0C10] font-semibold"
                                        : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                }`}
                            >
                                {g}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Camera Viewfinder */}
            {cameraOpen ? (
                <div className="space-y-3 rounded-xl border border-[#C9A45C]/45 bg-[#0D0F15] p-3">
                    <div className="relative overflow-hidden rounded-lg bg-black aspect-[4/3]">
                        <video
                            ref={videoRef}
                            playsInline
                            muted
                            autoPlay
                            className="h-full w-full object-cover"
                        />
                        {/* Subtle palm alignment guide */}
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <div className="flex h-[78%] w-[56%] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#C9A45C]/75 bg-black/10">
                                <Hand className="h-12 w-12 text-[#E6CB8E]/65" aria-hidden="true" />
                                <span className="mt-2 rounded bg-black/60 px-2.5 py-1 font-mono text-[10px] text-[#EFECE6]">
                                    Align open RIGHT palm here
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleCloseCamera}
                            aria-label="Close camera"
                            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85 cursor-pointer"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={handleFlipCamera}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#323748] bg-[#171A24] px-3 text-xs font-medium text-[#EFECE6] hover:border-[#C9A45C]/55 cursor-pointer"
                        >
                            <SwitchCamera className="h-3.5 w-3.5 text-[#C9A45C]" />
                            Flip Camera
                        </button>
                        <button
                            type="button"
                            onClick={handleCapturePhoto}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#C9A45C] to-[#D9B973] px-4 text-xs font-semibold text-[#0B0C10] hover:brightness-105 cursor-pointer"
                        >
                            <Camera className="h-4 w-4" />
                            Capture Right Palm
                        </button>
                    </div>
                </div>
            ) : previewUrl ? (
                <div className="space-y-3 rounded-xl border border-[#2A2F3E] bg-[#0D0F15] p-3.5">
                    <div className="relative overflow-hidden rounded-lg bg-[#171A24] max-h-80 flex items-center justify-center">
                        <img
                            src={previewUrl}
                            alt="Selected palm preview"
                            className="max-h-80 w-auto object-contain"
                        />
                        <button
                            type="button"
                            onClick={handleClearPhoto}
                            aria-label="Remove palm photo"
                            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] text-[#9BA0AD]">
                            Confirm this is your <strong className="text-[#E6CB8E]">right palm</strong> (open &amp; well-lit).
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#323748] bg-[#171A24] px-2.5 text-xs text-[#EFECE6] hover:border-[#C9A45C]/55 cursor-pointer"
                            >
                                <RefreshCw className="h-3 w-3" />
                                Replace
                            </button>
                            <button
                                type="button"
                                onClick={() => startCamera(facingMode)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#323748] bg-[#171A24] px-2.5 text-xs text-[#EFECE6] hover:border-[#C9A45C]/55 cursor-pointer"
                            >
                                <Camera className="h-3 w-3" />
                                Retake
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div
                    onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
                        dragActive
                            ? "border-[#C9A45C] bg-[#C9A45C]/10"
                            : "border-[#2F3547] bg-[#0D0F15] hover:border-[#C9A45C]/55"
                    }`}
                >
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#C9A45C]/40 bg-[#C9A45C]/12 text-[#E6CB8E]">
                        <Hand className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#EFECE6]">
                        Upload or Capture Your Right Palm
                    </h3>
                    <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[#9BA0AD]">
                        Hold your <strong className="text-[#EFECE6]">right palm</strong> flat facing the camera in bright, even light so your Heart, Head, Life, and Fate lines are clearly visible.
                    </p>

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#C9A45C] px-4 text-xs sm:text-sm font-semibold text-[#0B0C10] hover:brightness-105 cursor-pointer"
                        >
                            <Upload className="h-4 w-4" />
                            Upload Palm Photo
                        </button>
                        <button
                            type="button"
                            onClick={() => startCamera(facingMode)}
                            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#323748] bg-[#171A24] px-4 text-xs sm:text-sm font-medium text-[#EFECE6] hover:border-[#C9A45C]/55 cursor-pointer"
                        >
                            <Camera className="h-4 w-4 text-[#C9A45C]" />
                            Use Camera
                        </button>
                    </div>
                    <p className="mt-3 font-mono text-[10px] text-[#6E7485]">
                        JPG, PNG or WebP · Drag &amp; drop supported
                    </p>
                </div>
            )}

            <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
            />

            {cameraError && (
                <div className="flex items-start gap-2.5 rounded-lg border border-[#E08A54]/45 bg-[#E08A54]/10 px-3.5 py-2.5 text-xs text-[#F0B086]" role="alert">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>{cameraError}</p>
                </div>
            )}

            {/* Warning prompt (Wrong Hand / Not a Palm / Unclear / API Error) */}
            {warning && (
                <div
                    className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                        warning.type === "wrong_hand"
                            ? "border-[#E08A54]/55 bg-[#E08A54]/12 text-[#F0B086]"
                            : "border-[#C95C5C]/45 bg-[#C95C5C]/12 text-[#F2A7A7]"
                    }`}
                    role="alert"
                >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="space-y-1">
                        {warning.type === "wrong_hand" && (
                            <p className="font-semibold">Left Palm Detected — Right Palm Required</p>
                        )}
                        <p>{warning.message}</p>
                    </div>
                </div>
            )}

            {/* Strict Moderation Notice */}
            <div className="flex items-start gap-2 rounded-lg border border-[#222633] bg-[#0F1117] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#9BA0AD]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A45C]" />
                <p>
                    <strong className="text-[#EFECE6]">Safety Policy:</strong> Only clear photos of a human right palm are accepted. Uploading or capturing inappropriate or NSFW content results in an <strong className="text-[#F2A7A7]">immediate permanent ban</strong> of your account and/or IP address.
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
                <button
                    type="submit"
                    disabled={!compressed || analyzing}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C9A45C] to-[#D9B973] px-5 py-3.5 text-sm font-semibold tracking-wide text-[#0B0C10] shadow-lg shadow-[#C9A45C]/15 transition-transform hover:brightness-105 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                    {analyzing ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Analyzing Right Palm…
                        </>
                    ) : (
                        <>
                            <Sparkles className="h-4 w-4" />
                            Analyze My Palm
                        </>
                    )}
                </button>
                {previewUrl && (
                    <button
                        type="button"
                        onClick={handleClearPhoto}
                        className="inline-flex h-[50px] items-center gap-1.5 rounded-xl border border-[#323748] bg-[#171A24] px-4 text-xs sm:text-sm font-medium text-[#9BA0AD] hover:text-[#EFECE6] cursor-pointer"
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset
                    </button>
                )}
            </div>
        </form>
    );
}
