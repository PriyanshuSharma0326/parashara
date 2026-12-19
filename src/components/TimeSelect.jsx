import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

export default function TimeSelect({ value, options, onChange, ariaLabel, align = "center" }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const activeItemRef = useRef(null);

    useEffect(() => {
        if (!open) return;
        if (activeItemRef.current) {
            activeItemRef.current.scrollIntoView({ block: "center" });
        }
        function handleClickOutside(e) {
            if (ref.current && !ref.current.contains(e.target)) {
                setOpen(false);
            }
        }
        function handleKeyDown(e) {
            if (e.key === "Escape") setOpen(false);
        }
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                aria-label={ariaLabel}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2.5 font-mono text-sm tabular-nums outline-none transition-colors cursor-pointer ${
                    open
                        ? "border-[#C9A45C]/80 bg-[#0D0F15] text-[#F2D591] ring-1 ring-[#C9A45C]/30"
                        : "border-[#2A2F3E] bg-[#0D0F15] text-[#EFECE6] hover:border-[#3A4154]"
                }`}
            >
                <span className="truncate">{value}</span>
                <ChevronDown
                    className={`h-3.5 w-3.5 text-[#8D93A3] transition-transform ${open ? "rotate-180 text-[#C9A45C]" : ""}`}
                />
            </button>

            <AnimatePresence>
                {open && (
                    <motion.ul
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 3 }}
                        transition={{ duration: 0.14, ease: "easeOut" }}
                        role="listbox"
                        aria-label={ariaLabel}
                        className="absolute left-0 z-40 mt-1.5 max-h-52 w-full overflow-y-auto rounded-xl border border-[#2F3547] bg-[#141720] p-1 shadow-2xl shadow-black/70"
                    >
                        {options.map((opt) => {
                            const selected = opt === value;
                            return (
                                <li key={opt}>
                                    <button
                                        ref={selected ? activeItemRef : null}
                                        type="button"
                                        role="option"
                                        aria-selected={selected}
                                        onClick={() => {
                                            onChange(opt);
                                            setOpen(false);
                                        }}
                                        className={`w-full rounded-lg px-2.5 py-1.5 font-mono text-xs tabular-nums truncate transition-colors cursor-pointer ${
                                            align === "left" ? "text-left" : "text-center"
                                        } ${
                                            selected
                                                ? "bg-[#C9A45C] font-semibold text-[#0B0C10]"
                                                : "text-[#C6C9D2] hover:bg-[#222636] hover:text-[#EFECE6]"
                                        }`}
                                    >
                                        {opt}
                                    </button>
                                </li>
                            );
                        })}
                    </motion.ul>
                )}
            </AnimatePresence>
        </div>
    );
}
