"use client";

import { ArrowRight, Bell, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SeverityBadge } from "@/components/shared/UiPrimitives";
import type { OfficialAlert, SpaceWeatherSnapshot } from "@/types/space-weather";

export function LiveAlertToast({ snapshot }: { snapshot: SpaceWeatherSnapshot | null }) {
  const [activeToast, setActiveToast] = useState<OfficialAlert | null>(null);
  const seenRef = useRef<Set<string>>(new Set());
  const dismissedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!snapshot) return;
    const candidate = snapshot.events.alerts.find(
      (a) => a.severity !== "quiet" && !dismissedRef.current.has(a.id)
    );
    if (!candidate) return;

    if (!seenRef.current.has(candidate.id)) {
      seenRef.current.add(candidate.id);
      const timer = setTimeout(() => {
        setActiveToast(candidate);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [snapshot]);

  if (!activeToast) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] bg-white border border-black/10 rounded-2xl p-4 shadow-xl no-print">
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[#F8F0DC] text-[#8C6223] flex items-center justify-center">
            <Bell className="w-3.5 h-3.5" />
          </span>
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#4D6656]">
            Live NOAA Alert · {activeToast.code}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <SeverityBadge level={activeToast.severity} />
          <button
            onClick={() => {
              dismissedRef.current.add(activeToast.id);
              setActiveToast(null);
            }}
            aria-label="Dismiss alert toast"
            className="p-1 rounded-full text-[#686D66] hover:text-[#161817] hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="text-xs font-semibold text-[#161817] leading-snug">
        {activeToast.title}
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-[#686D66]">
        <span>{activeToast.issueDatetime.slice(0, 19)}Z</span>
        <Link
          href={`/alerts/${encodeURIComponent(activeToast.id)}`}
          onClick={() => {
            dismissedRef.current.add(activeToast.id);
            setActiveToast(null);
          }}
          className="inline-flex items-center gap-1 text-[#4D6656] font-medium hover:underline"
        >
          Details <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}
