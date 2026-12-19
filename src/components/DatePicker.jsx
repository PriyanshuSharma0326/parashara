import { useEffect, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseIsoDate(iso) {
    if (!iso) return null;
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
}

function toIsoDate(year, month, day) {
    return `${String(year).padStart(4, "0")}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatDisplayDate(iso) {
    const parsed = parseIsoDate(iso);
    if (!parsed) return "";
    return `${String(parsed.day).padStart(2, "0")} ${MONTHS[parsed.month].slice(0, 3)} ${parsed.year}`;
}

export default function DatePicker({ id, value, onChange, placeholder = "Select date of birth" }) {
    const today = new Date();
    const parsed = parseIsoDate(value);

    const [open, setOpen] = useState(false);
    const [viewYear, setViewYear] = useState(parsed?.year ?? 1995);
    const [viewMonth, setViewMonth] = useState(parsed?.month ?? 0);
    const containerRef = useRef(null);

    useEffect(() => {
        if (parsed) {
            setViewYear(parsed.year);
            setViewMonth(parsed.month);
        }
    }, [value]);

    useEffect(() => {
        if (!open) return;
        function handleClickOutside(e) {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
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

    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
        const d = daysInPrevMonth - i;
        const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
        const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
        cells.push({ year: prevYear, month: prevMonth, day: d, currentMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
        cells.push({ year: viewYear, month: viewMonth, day: d, currentMonth: true });
    }
    while (cells.length < 42) {
        const nextDay = cells.length - (firstDayOfMonth + daysInMonth) + 1;
        const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
        const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
        cells.push({ year: nextYear, month: nextMonth, day: nextDay, currentMonth: false });
    }

    function prevMonth() {
        if (viewMonth === 0) {
            setViewMonth(11);
            setViewYear((y) => Math.max(1900, y - 1));
        } else {
            setViewMonth((m) => m - 1);
        }
    }

    function nextMonth() {
        if (viewMonth === 11) {
            setViewMonth(0);
            setViewYear((y) => Math.min(2035, y + 1));
        } else {
            setViewMonth((m) => m + 1);
        }
    }

    function handleSelect(year, month, day) {
        onChange(toIsoDate(year, month, day));
        setOpen(false);
    }

    const years = [];
    for (let y = today.getFullYear(); y >= 1900; y--) {
        years.push(y);
    }

    return (
        <div ref={containerRef} className="relative">
            <button
                id={id}
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-haspopup="dialog"
                aria-expanded={open}
                className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm outline-none transition-colors cursor-pointer ${
                    open
                        ? "border-[#C9A45C]/80 bg-[#0D0F15] ring-1 ring-[#C9A45C]/30"
                        : "border-[#2A2F3E] bg-[#0D0F15] hover:border-[#3A4154]"
                }`}
            >
                <span className={value ? "text-[#EFECE6] font-mono tabular-nums" : "text-[#5F6575]"}>
                    {value ? formatDisplayDate(value) : placeholder}
                </span>
                <Calendar className="h-4 w-4 text-[#C9A45C]" aria-hidden="true" />
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.98 }}
                        transition={{ duration: 0.16, ease: "easeOut" }}
                        className="absolute left-0 z-40 mt-2 w-[300px] rounded-xl border border-[#2F3547] bg-[#141720] p-3.5 shadow-2xl shadow-black/70"
                        role="dialog"
                        aria-label="Choose date of birth"
                    >
                        {/* Month / Year Controls */}
                        <div className="mb-3 flex items-center justify-between gap-1.5">
                            <button
                                type="button"
                                onClick={prevMonth}
                                aria-label="Previous month"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2A2F3E] bg-[#0D0F15] text-[#C6C9D2] transition-colors hover:border-[#C9A45C]/60 hover:text-[#F2D591] cursor-pointer"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>

                            <div className="flex items-center gap-1.5">
                                <select
                                    aria-label="Month"
                                    value={viewMonth}
                                    onChange={(e) => setViewMonth(Number(e.target.value))}
                                    className="rounded-lg border border-[#2A2F3E] bg-[#0D0F15] px-2 py-1.5 text-xs font-medium text-[#EFECE6] outline-none focus:border-[#C9A45C]/70 cursor-pointer"
                                >
                                    {MONTHS.map((m, idx) => (
                                        <option key={m} value={idx}>
                                            {m.slice(0, 3)}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    aria-label="Year"
                                    value={viewYear}
                                    onChange={(e) => setViewYear(Number(e.target.value))}
                                    className="rounded-lg border border-[#2A2F3E] bg-[#0D0F15] px-2 py-1.5 font-mono text-xs text-[#EFECE6] outline-none focus:border-[#C9A45C]/70 cursor-pointer"
                                >
                                    {years.map((y) => (
                                        <option key={y} value={y}>
                                            {y}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <button
                                type="button"
                                onClick={nextMonth}
                                aria-label="Next month"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2A2F3E] bg-[#0D0F15] text-[#C6C9D2] transition-colors hover:border-[#C9A45C]/60 hover:text-[#F2D591] cursor-pointer"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Weekday Headers */}
                        <div className="mb-1 grid grid-cols-7 text-center font-mono text-[10px] uppercase tracking-wider text-[#7F8699]">
                            {WEEKDAYS.map((wd) => (
                                <span key={wd} className="py-1">
                                    {wd}
                                </span>
                            ))}
                        </div>

                        {/* Days Grid */}
                        <div className="grid grid-cols-7 gap-0.5">
                            {cells.map((cell, idx) => {
                                const isSelected =
                                    parsed &&
                                    parsed.year === cell.year &&
                                    parsed.month === cell.month &&
                                    parsed.day === cell.day;
                                const isToday =
                                    today.getFullYear() === cell.year &&
                                    today.getMonth() === cell.month &&
                                    today.getDate() === cell.day;

                                return (
                                    <button
                                        key={`${cell.year}-${cell.month}-${cell.day}-${idx}`}
                                        type="button"
                                        onClick={() => handleSelect(cell.year, cell.month, cell.day)}
                                        className={`h-8 rounded-lg font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                                            isSelected
                                                ? "bg-[#C9A45C] font-semibold text-[#0B0C10]"
                                                : isToday
                                                    ? "border border-[#C9A45C]/50 bg-[#C9A45C]/12 text-[#F2D591]"
                                                    : cell.currentMonth
                                                        ? "text-[#E6E3DC] hover:bg-[#222636]"
                                                        : "text-[#565C6E] hover:bg-[#1B1F2B]"
                                        }`}
                                    >
                                        {cell.day}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Footer Actions */}
                        <div className="mt-3 flex items-center justify-between border-t border-[#222633] pt-2.5 text-xs">
                            <button
                                type="button"
                                onClick={() => {
                                    onChange("");
                                    setOpen(false);
                                }}
                                className="text-[#8D93A3] hover:text-[#EFECE6] cursor-pointer"
                            >
                                Clear
                            </button>
                            <button
                                type="button"
                                onClick={() => handleSelect(today.getFullYear(), today.getMonth(), today.getDate())}
                                className="font-medium text-[#C9A45C] hover:text-[#F2D591] cursor-pointer"
                            >
                                Today
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
