import { useState, useRef, useEffect } from "react";
import { HelpCircle } from "lucide-react";

export default function Tooltip({ title, content, align = "center", children }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return;
        function handleOutside(e) {
            if (ref.current && !ref.current.contains(e.target)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, [open]);

    const alignClass =
        align === "left"
            ? "left-0"
            : align === "right"
                ? "right-0"
                : "left-1/2 -translate-x-1/2";

    return (
        <span
            ref={ref}
            className="relative inline-flex items-center"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
        >
            {children ? (
                children
            ) : (
                <button
                    type="button"
                    aria-label={title ? `About ${title}` : "More information"}
                    onClick={() => setOpen((v) => !v)}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setOpen(false)}
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[#7F8699] transition-colors hover:text-[#E6CB8E] focus:text-[#E6CB8E] focus:outline-none cursor-pointer"
                >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
            )}

            {open && (
                <span
                    role="tooltip"
                    className={`pointer-events-none absolute bottom-full z-50 mb-2 w-64 rounded-xl border border-[#353B4E] bg-[#161923] px-3 py-2.5 text-left text-[11px] leading-relaxed text-[#D7DAE2] shadow-2xl shadow-black/75 ${alignClass}`}
                >
                    {title && (
                        <span className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#E6CB8E]">
                            {title}
                        </span>
                    )}
                    <span className="block">{content}</span>
                </span>
            )}
        </span>
    );
}
