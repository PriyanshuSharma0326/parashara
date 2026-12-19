import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Compass, Sparkles } from "lucide-react";

const LOADING_STEPS = [
    "Converting local birth time to UTC & Sidereal Time…",
    "Computing VSOP87 planetary longitudes & Lahiri Ayanamsa…",
    "Calculating Lagna, D1 Rashi & D9 Navamsha placements…",
    "Evaluating Panchadha Maitri dignities, Drishti & Yogas…",
    "Mapping Vimshottari Dasha windows & live Gochar transits…",
    "Preparing your Shastra dossier…",
];

const STEP_DURATION_MS = 560;

export default function GeneratingChartLoader({ name, onComplete }) {
    const [stepIndex, setStepIndex] = useState(0);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        const interval = setInterval(() => {
            setStepIndex((prev) => (prev >= LOADING_STEPS.length - 1 ? prev : prev + 1));
        }, STEP_DURATION_MS);

        const doneTimer = setTimeout(() => {
            onComplete();
        }, LOADING_STEPS.length * STEP_DURATION_MS + 180);

        return () => {
            clearInterval(interval);
            clearTimeout(doneTimer);
        };
    }, [onComplete]);

    const progress = Math.min(100, Math.round(((stepIndex + 1) / LOADING_STEPS.length) * 100));

    return (
        <main
            className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center"
            role="status"
            aria-live="polite"
        >
            {/* Rotating Celestial Kundli Emblem (theme accent aware) */}
            <div className="relative mb-8 flex h-28 w-28 items-center justify-center">
                <motion.svg
                    viewBox="0 0 120 120"
                    className="h-full w-full"
                    animate={shouldReduceMotion ? undefined : { rotate: 360 }}
                    transition={{ duration: 18, ease: "linear", repeat: Infinity }}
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
                        strokeOpacity="0.48"
                        strokeWidth="1"
                    />
                    <rect
                        x="26"
                        y="26"
                        width="68"
                        height="68"
                        fill="none"
                        stroke="var(--accent)"
                        strokeOpacity="0.78"
                        strokeWidth="1.2"
                        transform="rotate(45 60 60)"
                    />
                    <circle cx="60" cy="6" r="2.8" fill="var(--accent-light)" />
                </motion.svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A45C]/40 bg-[#12141B] text-[#E6CB8E] shadow-lg">
                        <Compass className="h-5 w-5" aria-hidden="true" />
                    </div>
                </div>
            </div>

            <p className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#C9A45C]">
                Casting Birth Chart
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#EFECE6]">
                {name ? `Analyzing ${name}'s Kundli` : "Analyzing Your Kundli"}
            </h2>

            {/* Rotating Status Message */}
            <div className="mt-4 flex h-12 items-center justify-center">
                <AnimatePresence mode="wait">
                    <motion.p
                        key={stepIndex}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
                        className="text-sm text-[#B8BDC9]"
                    >
                        {LOADING_STEPS[stepIndex]}
                    </motion.p>
                </AnimatePresence>
            </div>

            {/* Smooth Progress Bar */}
            <div className="mt-4 w-full max-w-sm">
                <div className="h-1.5 w-full overflow-hidden rounded-full border border-[#252935] bg-[#12141B]">
                    <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-[#C9A45C] to-[#F0D696]"
                        initial={{ width: "8%" }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                    />
                </div>
                <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-[#7D8394]">
                    <span className="inline-flex items-center gap-1 text-[#C9A45C]">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        VSOP87 · Lahiri Sidereal
                    </span>
                    <span className="tabular-nums">{progress}%</span>
                </div>
            </div>
        </main>
    );
}
