"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface HubTabItem {
  href: string;
  label: string;
}

export const SOLAR_HUB_TABS: HubTabItem[] = [
  { href: "/solar", label: "Live Solar & Wind" },
  { href: "/solar/events", label: "Flares & CMEs" },
  { href: "/isro", label: "ISRO Aditya-L1" },
  { href: "/history", label: "7-Day History" },
];

export const ALERTS_HUB_TABS: HubTabItem[] = [
  { href: "/alerts", label: "Official Alerts" },
  { href: "/forecast", label: "3-Day Forecast" },
  { href: "/aurora", label: "Aurora Map" },
];

export const AI_HUB_TABS: HubTabItem[] = [
  { href: "/copilot", label: "Copilot Q&A" },
  { href: "/intelligence", label: "Impact Translator & Briefing" },
];

export const PLATFORM_HUB_TABS: HubTabItem[] = [
  { href: "/reports", label: "PDF & Share Reports" },
  { href: "/data-health", label: "Data Health" },
  { href: "/learning", label: "Learning Lab" },
  { href: "/about", label: "Methodology & Credits" },
];

export function HubTabs({ tabs }: { tabs: HubTabItem[] }) {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-center gap-1.5 pb-1">
      {tabs.map((tab) => {
        const active = pathname === tab.href || (tab.href !== "/" && pathname.startsWith(tab.href + "/"));
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
              active
                ? "bg-[#141614] text-white"
                : "bg-white text-[#686D66] border border-black/8 hover:text-[#161817] hover:bg-[#F7F7F4]"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
