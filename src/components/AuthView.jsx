import { useState } from "react";
import { Mail, Lock, User, ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import ParasharaLogo from "@/components/ParasharaLogo";
import { SectionWrapper } from "@/lib/MotionWrappers";
import {
    auth,
    googleProvider,
    isFirebaseConfigured,
    signInWithPopup,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    updateProfile,
    formatAuthError,
} from "@/lib/firebase";

export default function AuthView({ onGuestContinue }) {
    const [mode, setMode] = useState("signin"); // "signin" | "signup"
    const [displayName, setDisplayName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleGoogleLogin() {
        if (!isFirebaseConfigured) {
            setError("Firebase keys are not added yet. Copy .env.example to .env.local to enable Google login, or continue as Guest below.");
            return;
        }
        setError("");
        setLoading(true);
        try {
            await signInWithPopup(auth, googleProvider);
        } catch (err) {
            setError(formatAuthError(err));
        } finally {
            setLoading(false);
        }
    }

    async function handleEmailSubmit(e) {
        e.preventDefault();
        if (!isFirebaseConfigured) {
            setError("Firebase keys are not added yet. Copy .env.example to .env.local to enable Email/Password login, or continue as Guest below.");
            return;
        }
        setError("");
        setLoading(true);
        try {
            if (mode === "signup") {
                const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
                if (displayName.trim()) {
                    await updateProfile(cred.user, { displayName: displayName.trim() });
                }
            } else {
                await signInWithEmailAndPassword(auth, email.trim(), password);
            }
        } catch (err) {
            setError(formatAuthError(err));
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-12">
            <SectionWrapper className="w-full text-center mb-7">
                <div className="mb-4 flex justify-center">
                    <ParasharaLogo className="h-14 w-14 drop-shadow-[0_12px_22px_rgba(0,0,0,0.34)]" />
                </div>
                <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-[#EFECE6]">
                    Parashara
                </h1>
                <p className="mt-2 text-sm text-[#9BA0AD]">
                    Sign in to save your birth chart, Q&amp;A threads, and theme preferences across visits.
                </p>
            </SectionWrapper>

            <SectionWrapper delay={0.08} className="w-full space-y-4">
                <div className="rounded-2xl border border-[#262A37] bg-[#12141B]/95 p-6 shadow-2xl shadow-black/40 space-y-5">
                    {!isFirebaseConfigured && (
                        <div className="flex items-start gap-2.5 rounded-xl border border-[#C9A45C]/35 bg-[#C9A45C]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#E6CB8E]">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            <p>
                                Add your Firebase credentials to <code className="font-mono text-[11px]">.env.local</code> (see <code className="font-mono text-[11px]">.env.example</code>) to activate cloud login. Guest mode works right away.
                            </p>
                        </div>
                    )}

                    {/* Google Sign-In Button */}
                    <button
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#323748] bg-[#171A24] px-4 py-3 text-sm font-medium text-[#EFECE6] transition-colors hover:border-[#C9A45C]/55 hover:bg-[#1E222E] disabled:opacity-50 cursor-pointer"
                    >
                        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                            <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                            <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                            <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z" />
                            <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                        </svg>
                        Continue with Google
                    </button>

                    <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#6E7485]">
                        <div className="h-[1px] flex-1 bg-[#252935]" />
                        or email
                        <div className="h-[1px] flex-1 bg-[#252935]" />
                    </div>

                    {/* Email / Password Toggle */}
                    <div className="grid grid-cols-2 rounded-lg border border-[#2A2F3E] bg-[#0D0F15] p-0.5">
                        {[
                            { id: "signin", label: "Sign In" },
                            { id: "signup", label: "Create Account" },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => {
                                    setMode(tab.id);
                                    setError("");
                                }}
                                className={`rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                                    mode === tab.id
                                        ? "bg-[#C9A45C] text-[#0B0C10] font-semibold"
                                        : "text-[#9BA0AD] hover:text-[#EFECE6]"
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                        {mode === "signup" && (
                            <div className="relative">
                                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8091]" />
                                <input
                                    type="text"
                                    placeholder="Your name"
                                    value={displayName}
                                    onChange={(e) => setDisplayName(e.target.value)}
                                    className="w-full rounded-lg border border-[#2A2F3E] bg-[#0D0F15] py-2.5 pl-10 pr-3.5 text-sm text-[#EFECE6] placeholder-[#5F6575] outline-none focus:border-[#C9A45C]/70"
                                />
                            </div>
                        )}

                        <div className="relative">
                            <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8091]" />
                            <input
                                type="email"
                                required
                                placeholder="Email address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full rounded-lg border border-[#2A2F3E] bg-[#0D0F15] py-2.5 pl-10 pr-3.5 text-sm text-[#EFECE6] placeholder-[#5F6575] outline-none focus:border-[#C9A45C]/70"
                            />
                        </div>

                        <div className="relative">
                            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8091]" />
                            <input
                                type="password"
                                required
                                minLength={6}
                                placeholder="Password (min 6 characters)"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-lg border border-[#2A2F3E] bg-[#0D0F15] py-2.5 pl-10 pr-3.5 text-sm text-[#EFECE6] placeholder-[#5F6575] outline-none focus:border-[#C9A45C]/70"
                            />
                        </div>

                        {error && (
                            <p
                                className="rounded-lg border border-[#C95C5C]/45 bg-[#C95C5C]/12 px-3 py-2 text-xs text-[#F2A7A7]"
                                role="alert"
                            >
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C9A45C] to-[#D9B973] px-4 py-3 text-sm font-semibold text-[#0B0C10] transition-transform hover:brightness-105 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                        >
                            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                            {mode === "signup" ? "Create Account" : "Sign In"}
                        </button>
                    </form>
                </div>

                {/* Guest Mode Option */}
                <button
                    type="button"
                    onClick={onGuestContinue}
                    className="group flex w-full items-center justify-between rounded-xl border border-[#252935] bg-[#12141B]/70 px-4 py-3.5 text-left transition-colors hover:border-[#C9A45C]/45 hover:bg-[#171A24] cursor-pointer"
                >
                    <div>
                        <p className="text-sm font-medium text-[#EFECE6]">Continue as Guest</p>
                        <p className="text-xs text-[#8D93A3]">
                            No login needed — your chart will clear if you refresh the page.
                        </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#C9A45C] transition-transform group-hover:translate-x-0.5" />
                </button>
            </SectionWrapper>
        </main>
    );
}
