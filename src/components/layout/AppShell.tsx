"use client";

import {
  Activity,
  Bell,
  FileText,
  Globe,
  Menu,
  MessageSquare,
  Radio,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LiveAlertToast } from "@/components/shared/LiveAlertToast";
import { SeverityBadge } from "@/components/shared/UiPrimitives";
import { useAlertNotifications, useSpaceWeatherSnapshot, useUserPreferences } from "@/hooks/useSpaceWeather";

/**
 * 7 crystal-clear, jury-friendly navigation hubs.
 * Sub-pages share clean pill tabs inside each hub so nothing is buried or cluttered.
 */
const NAV_ITEMS = [
  {
    href: "/",
    label: "Overview",
    icon: Activity,
    match: ["/"],
  },
  {
    href: "/solar",
    label: "Solar & ISRO",
    icon: Sun,
    match: ["/solar", "/isro", "/history"],
  },
  {
    href: "/earth",
    label: "3D Observatory",
    icon: Globe,
    match: ["/earth"],
  },
  {
    href: "/alerts",
    label: "Alerts & Aurora",
    icon: ShieldAlert,
    match: ["/alerts", "/forecast", "/aurora"],
  },
  {
    href: "/impacts",
    label: "Earth Impacts",
    icon: Radio,
    match: ["/impacts"],
  },
  {
    href: "/copilot",
    label: "AI Copilot",
    icon: MessageSquare,
    match: ["/copilot", "/intelligence"],
  },
  {
    href: "/reports",
    label: "Reports & Health",
    icon: FileText,
    match: ["/reports", "/data-health", "/learning", "/about", "/search"],
  },
];

function isHubActive(pathname: string, match: string[]): boolean {
  return match.some((prefix) =>
    prefix === "/" ? pathname === "/" : pathname === prefix || pathname.startsWith(prefix + "/")
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [utcNow, setUtcNow] = useState<string>("");

  const { snapshot, refreshing, refresh } = useSpaceWeatherSnapshot();
  const { prefs } = useUserPreferences();
  useAlertNotifications(snapshot, prefs);

  useEffect(() => {
    const updateClock = () => {
      setUtcNow(new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC");
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    router.push(`/search?q=${encodeURIComponent(q)}`);
    setMobileOpen(false);
  };

  const healthyCount = snapshot?.health.filter((h) => h.status === "ok").length ?? 0;
  const totalCount = snapshot?.health.length ?? 14;
  const activeAlertsCount =
    snapshot?.events.alerts.filter((a) => a.severity !== "quiet").length ?? 0;

  return (
    <div className="min-h-screen flex bg-[#141614] text-[#161817]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#141614] focus:text-[#F4F0E6] focus:text-xs focus:font-medium focus:shadow-lg"
      >
        Skip to main content
      </a>
      {/* Mobile drawer backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-64 bg-[#141614] text-[#EAE5D9] flex flex-col transition-transform duration-200 lg:hidden no-print ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#F4F0E6] text-[#141614] flex items-center justify-center font-bold text-sm">
              ☀
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight">SOLAR SENTINEL</div>
              <div className="text-[10px] text-white/50 font-mono">
                {healthyCount}/{totalCount} LIVE · 3S SYNC
              </div>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="text-white/60 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isHubActive(pathname, item.match);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition-colors ${
                  active
                    ? "bg-[#F4F0E6] text-[#141614] font-semibold"
                    : "text-white/75 hover:text-white hover:bg-white/10"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Link
            href="/settings"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition-colors ${
              pathname === "/settings"
                ? "bg-[#F4F0E6] text-[#141614] font-semibold"
                : "text-white/75 hover:text-white hover:bg-white/10"
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Preferences</span>
          </Link>
        </nav>
      </aside>

      {/* Clean 7-Section Obsidian Navigation Rail (Desktop) */}
      <aside className="hidden lg:flex sticky top-0 h-screen w-[92px] shrink-0 bg-[#141614] flex-col items-center py-5 justify-between no-print">
        <div className="flex flex-col items-center gap-5 w-full">
          <Link
            href="/"
            title="SOLAR SENTINEL"
            className="w-10 h-10 rounded-xl bg-[#F4F0E6] text-[#141614] flex items-center justify-center font-semibold text-base shadow-sm hover:scale-105 transition-transform"
          >
            ☀
          </Link>

          <nav aria-label="Primary navigation" className="flex flex-col items-center gap-1.5 w-full px-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isHubActive(pathname, item.match);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`w-full py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
                    active
                      ? "bg-[#F4F0E6] text-[#141614] shadow-sm font-medium"
                      : "text-white/60 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-[17px] h-[17px]" />
                  <span className="text-[10px] leading-tight text-center tracking-tight">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2 w-full px-2">
          <Link
            href="/settings"
            className={`w-full py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors ${
              pathname === "/settings"
                ? "bg-[#F4F0E6] text-[#141614] font-medium"
                : "text-white/60 hover:text-white hover:bg-white/10"
            }`}
          >
            <Settings className="w-[16px] h-[16px]" />
            <span className="text-[10px] leading-tight">Settings</span>
          </Link>
          <div
            title={`${healthyCount}/${totalCount} Live Feeds`}
            className="text-[9px] font-mono text-[#91A187]"
          >
            {healthyCount}/{totalCount}
          </div>
        </div>
      </aside>

      {/* Main Warm Alabaster Canvas */}
      <div className="flex-1 min-w-0 bg-[#ECECE7] lg:rounded-l-[26px] flex flex-col min-h-screen shadow-2xl overflow-x-hidden">
        {/* Minimal Airy Top Bar */}
        <header className="sticky top-0 z-30 bg-[#ECECE7]/90 backdrop-blur-md px-5 lg:px-8 py-4 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-9 h-9 rounded-full bg-white border border-black/10 flex items-center justify-center text-[#161817]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-sm font-semibold tracking-tight text-[#161817] whitespace-nowrap">
                SOLAR SENTINEL
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-[11px] font-mono text-[#4D6656] border border-black/5 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4D6656] animate-pulse" />
                LIVE · {utcNow || "SYNCING UTC..."}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <form
              onSubmit={handleSearch}
              className="hidden md:flex items-center bg-white rounded-full pl-4 pr-1.5 py-1 border border-black/5 shadow-xs"
            >
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search flares, CMEs, alerts..."
                aria-label="Search flares, CMEs, and alerts"
                className="w-40 xl:w-56 text-xs bg-transparent text-[#161817] placeholder:text-[#686D66]/70 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Search"
                className="w-7 h-7 rounded-full bg-[#141614] text-white flex items-center justify-center hover:bg-[#4D6656] transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>

            {snapshot && (
              <div className="hidden xl:block">
                <SeverityBadge level={snapshot.overallSeverity} />
              </div>
            )}

            <Link
              href="/alerts"
              title="Official Alerts"
              aria-label={`Official Alerts (${activeAlertsCount} active)`}
              className="relative w-9 h-9 rounded-full bg-white border border-black/5 flex items-center justify-center text-[#161817] hover:bg-[#F7F7F4] transition-colors shadow-xs"
            >
              <Bell className="w-4 h-4" />
              {activeAlertsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#B4643E] text-white text-[9px] font-mono flex items-center justify-center">
                  {activeAlertsCount}
                </span>
              )}
            </Link>

            <button
              onClick={refresh}
              disabled={refreshing}
              title="Force Refresh Telemetry"
              aria-label="Force Refresh Telemetry"
              className="w-9 h-9 rounded-full bg-white border border-black/5 flex items-center justify-center text-[#161817] hover:bg-[#F7F7F4] transition-colors shadow-xs cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-[#4D6656]" : ""}`} />
            </button>
          </div>
        </header>

        {/* Main Bento Workspace */}
        <main id="main-content" className="flex-1 px-5 lg:px-8 pb-8 max-w-[1520px] w-full mx-auto">
          {children}
        </main>
        <LiveAlertToast snapshot={snapshot} />
      </div>
    </div>
  );
}
