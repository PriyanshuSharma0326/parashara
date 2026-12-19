import { ShieldCheck } from "lucide-react";
import { PRIVACY_DISCLAIMER } from "@/constants/constants";

export default function PrivacyBadge({ variant = "card", className = "" }) {
    if (variant === "compact") {
        return (
            <div
                className={`flex items-start gap-2.5 rounded-lg border border-[#5FA683]/30 bg-[#5FA683]/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#BBD7C8] ${className}`}
                role="status"
            >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#6CC49B]" aria-hidden="true" />
                <p>{PRIVACY_DISCLAIMER}</p>
            </div>
        );
    }

    if (variant === "print") {
        return (
            <div
                className={`flex items-start gap-2 border-t border-[#D2D4DC] pt-3 text-[7.8pt] leading-snug text-[#464955] ${className}`}
            >
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2E6B4F]" aria-hidden="true" />
                <p>{PRIVACY_DISCLAIMER}</p>
            </div>
        );
    }

    return (
        <div
            className={`flex items-start gap-3 rounded-xl border border-[#5FA683]/35 bg-[#0F1B17]/80 px-4 py-3.5 text-xs leading-relaxed text-[#C4DFD1] shadow-sm ${className}`}
            role="status"
        >
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#5FA683]/40 bg-[#5FA683]/15">
                <ShieldCheck className="h-4 w-4 text-[#74D0A4]" aria-hidden="true" />
            </div>
            <div>
                <p className="mb-0.5 font-medium tracking-wide text-[#A6E5C5]">
                    Zero-Storage Privacy Guarantee
                </p>
                <p className="text-[#B8CFC3]">{PRIVACY_DISCLAIMER}</p>
            </div>
        </div>
    );
}
