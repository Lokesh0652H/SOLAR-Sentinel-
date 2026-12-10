"use client";

import { Bell } from "lucide-react";
import { useState } from "react";
import { PanelHeader } from "@/components/shared/UiPrimitives";
import { useUserPreferences } from "@/hooks/useSpaceWeather";
import type { OfficialAlert } from "@/types/space-weather";

const ALERT_CATEGORIES: OfficialAlert["category"][] = [
  "Geomagnetic",
  "Solar Radiation",
  "Radio Blackout",
  "Electron Flux",
  "Solar Flare",
  "Summary",
];

export default function SettingsPage() {
  const { prefs, updatePrefs } = useUserPreferences();
  const [permStatus, setPermStatus] = useState<string>(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const toggleCategory = (cat: OfficialAlert["category"]) => {
    const exists = prefs.enabledCategories.includes(cat);
    const next = exists
      ? prefs.enabledCategories.filter((c) => c !== cat)
      : [...prefs.enabledCategories, cat];
    updatePrefs({ enabledCategories: next });
    setSavedNotice("Monitoring preferences saved locally.");
  };

  const requestNotificationPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPermStatus("unsupported");
      return;
    }
    const result = await Notification.requestPermission();
    setPermStatus(result);
    if (result === "granted") {
      updatePrefs({ browserNotificationsEnabled: true });
      new Notification("SOLAR SENTINEL", {
        body: "Alert monitoring enabled for matching NOAA thresholds.",
      });
    } else {
      updatePrefs({ browserNotificationsEnabled: false });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="sentinel-panel p-5">
        <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
          Features 24 & 25 · Monitoring Thresholds & Browser Notifications
        </div>
        <h1 className="text-2xl font-semibold text-[#161817] mt-1">
          Custom Monitoring Preferences
        </h1>
      </div>

      {savedNotice && (
        <div className="p-3 rounded bg-[#4D6656] text-white border border-[#91A187]/40 text-xs font-mono text-[#161817]">
          {savedNotice}
        </div>
      )}

      <div className="sentinel-panel p-5 space-y-5">
        <PanelHeader
          eyebrow="Alert Filtering"
          title="Monitored NOAA Alert Categories"
          source="Saved to Browser LocalStorage"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {ALERT_CATEGORIES.map((cat) => {
            const active = prefs.enabledCategories.includes(cat);
            return (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={`p-3 rounded text-left text-xs font-mono border cursor-pointer transition-colors ${
                  active
                    ? "bg-[#4D6656] text-white border-[#4D6656]/50 text-[#161817]"
                    : "bg-[#F7F7F4] border-black/8 text-[#686D66]"
                }`}
              >
                {active ? "✓ " : "○ "}
                {cat}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          <div>
            <label className="block text-xs font-mono text-[#4D6656] mb-1.5">
              Planetary Kp Alert Threshold: Kp ≥ {prefs.kpAlertThreshold}
            </label>
            <input
              type="range"
              min={3}
              max={8}
              step={1}
              value={prefs.kpAlertThreshold}
              onChange={(e) => {
                updatePrefs({ kpAlertThreshold: Number(e.target.value) });
                setSavedNotice("Kp threshold updated.");
              }}
              className="w-full accent-[#4D6656]"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-[#4D6656] mb-1.5">
              Minimum Solar Flare Notification Class
            </label>
            <select
              value={prefs.xrayAlertClass}
              onChange={(e) => {
                updatePrefs({ xrayAlertClass: e.target.value as "C" | "M" | "X" });
                setSavedNotice("X-ray class threshold updated.");
              }}
              className="w-full px-3 py-2 rounded bg-[#F7F7F4] border border-black/10 text-xs font-mono text-[#161817]"
            >
              <option value="C">Class C and above</option>
              <option value="M">Class M and above (Recommended)</option>
              <option value="X">Class X only (Major flares)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="sentinel-panel p-5 space-y-4">
        <PanelHeader
          eyebrow="Feature 25 · Explicit Permission"
          title="Browser Push Notifications"
          source={`Permission State: ${permStatus}`}
        />
        <p className="text-xs text-[#686D66] leading-relaxed">
          Solar Sentinel never sends repeated notifications for the same alert ID and only fires when new matching NOAA SWPC alerts arrive while browser notifications are explicitly enabled.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={requestNotificationPermission}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#4D6656] text-white border border-[#4D6656]/45 text-xs font-mono uppercase text-[#161817] cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 text-[#4D6656]" />
            {permStatus === "granted" ? "Permission Granted · Test Alert" : "Enable Browser Notifications"}
          </button>

          <label className="inline-flex items-center gap-2 text-xs font-mono text-[#161817] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.browserNotificationsEnabled}
              onChange={(e) => updatePrefs({ browserNotificationsEnabled: e.target.checked })}
              className="accent-[#4D6656]"
            />
            Active monitoring alerts enabled
          </label>
        </div>
      </div>
    </div>
  );
}
