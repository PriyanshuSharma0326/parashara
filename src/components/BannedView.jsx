import { ShieldBan } from "lucide-react";
import ParasharaLogo from "@/components/ParasharaLogo";

export default function BannedView({ reason, bannedAt }) {
    const formattedDate = bannedAt
        ? new Date(bannedAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
          })
        : null;

    return (
        <main className="obsidian-backdrop min-h-screen flex items-center justify-center px-4 py-12">
            <div className="w-full max-w-lg rounded-2xl border border-[#C95C5C]/55 bg-[#12141B] p-8 text-center shadow-2xl shadow-black/50 space-y-5">
                <div className="flex justify-center">
                    <ParasharaLogo className="h-12 w-12 opacity-80 grayscale" />
                </div>

                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#C95C5C]/50 bg-[#C95C5C]/12 text-[#F2A7A7]">
                    <ShieldBan className="h-8 w-8" aria-hidden="true" />
                </div>

                <div className="space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-[#F2A7A7]">
                        Access Restricted
                    </p>
                    <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#EFECE6]">
                        You Have Been Banned
                    </h1>
                    <p className="text-sm leading-relaxed text-[#B8BDC9]">
                        Your account and/or network address has been permanently banned from accessing Parashara due to uploading or capturing inappropriate or NSFW content.
                    </p>
                </div>

                {(reason || formattedDate) && (
                    <div className="rounded-xl border border-[#C95C5C]/35 bg-[#C95C5C]/10 px-4 py-3 text-left text-xs space-y-1">
                        {reason && (
                            <p className="text-[#F2A7A7]">
                                <span className="font-mono uppercase tracking-wider text-[10px] mr-1.5">
                                    Reason:
                                </span>
                                {reason}
                            </p>
                        )}
                        {formattedDate && (
                            <p className="text-[#9BA0AD]">
                                <span className="font-mono uppercase tracking-wider text-[10px] mr-1.5">
                                    Recorded:
                                </span>
                                {formattedDate}
                            </p>
                        )}
                    </div>
                )}

                <p className="font-mono text-[10.5px] text-[#6E7485]">
                    All reading tools, saved charts, and account actions have been disabled.
                </p>
            </div>
        </main>
    );
}
