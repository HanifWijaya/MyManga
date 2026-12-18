import Link from "next/link";
import { Clock, RotateCw, ChevronLeft } from "lucide-react";

interface RateLimitNoticeProps {
  retryAfterSeconds: number;
  retryHref: string;
  backHref: string;
  backLabel?: string;
}

/**
 * Shared dark-mode error panel displayed when MangaDex returns HTTP 429 rate limiting.
 */
export default function RateLimitNotice({
  retryAfterSeconds,
  retryHref,
  backHref,
  backLabel = "Back to Explore",
}: RateLimitNoticeProps) {
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-amber-800/60 bg-zinc-900/70 p-8 text-center backdrop-blur-xl shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-950/80 border border-amber-700/50 mx-auto mb-4">
          <Clock className="h-6 w-6 text-amber-400" />
        </div>
        <h2 className="text-lg font-black text-white">MangaDex Rate Limit Reached</h2>
        <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
          Permintaan ke API MangaDex terlalu cepat dalam 1 menit terakhir. Silakan tunggu sekitar{" "}
          <span className="font-bold text-amber-300">{retryAfterSeconds} detik</span> lalu coba
          muat ulang.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href={retryHref}
            className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-black hover:bg-amber-400 transition"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>Retry Now</span>
          </a>
          <Link
            href={backHref}
            className="flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 px-4 py-2.5 text-xs font-bold text-zinc-200 hover:bg-zinc-700 transition"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>{backLabel}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
