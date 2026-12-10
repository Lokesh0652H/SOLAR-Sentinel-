"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { SpaceWeatherSnapshot, UserPreferences } from "@/types/space-weather";

const PREFS_KEY = "solar_sentinel_preferences_v1";
const NOTIFIED_KEY = "solar_sentinel_notified_alert_ids_v1";

export const DEFAULT_PREFERENCES: UserPreferences = {
  enabledCategories: [
    "Geomagnetic",
    "Solar Radiation",
    "Radio Blackout",
    "Electron Flux",
    "Solar Flare",
  ],
  kpAlertThreshold: 5,
  xrayAlertClass: "M",
  browserNotificationsEnabled: false,
  defaultTimeWindowHours: 72,
};

interface SpaceWeatherContextValue {
  snapshot: SpaceWeatherSnapshot | null;
  loading: boolean;
  error: string | null;
  refreshing: boolean;
  refresh: () => void;
}

const SpaceWeatherContext = createContext<SpaceWeatherContextValue | null>(null);

export function SpaceWeatherProvider({
  children,
  refreshIntervalMs = 30_000,
}: {
  children: React.ReactNode;
  refreshIntervalMs?: number;
}) {
  const [snapshot, setSnapshot] = useState<SpaceWeatherSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);

  const fetchSnapshot = useCallback(async (mode: "initial" | "poll" | "manual" = "poll") => {
    if (mode === "poll" && inFlightRef.current) return;
    if (mode !== "poll") {
      abortRef.current?.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;
    inFlightRef.current = true;

    if (mode === "manual") setRefreshing(true);
    else if (mode === "initial") setLoading(true);

    try {
      const res = await fetch("/api/space-weather", {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`Telemetry API returned ${res.status}`);
      }
      const data = (await res.json()) as SpaceWeatherSnapshot;
      setSnapshot(data);
      setError(null);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Failed to load live telemetry");
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchSnapshot("initial");
    }, 0);
    const id = setInterval(() => void fetchSnapshot("poll"), refreshIntervalMs);
    return () => {
      clearTimeout(timer);
      clearInterval(id);
      abortRef.current?.abort();
    };
  }, [fetchSnapshot, refreshIntervalMs]);

  const refresh = useCallback(() => {
    void fetchSnapshot("manual");
  }, [fetchSnapshot]);

  return (
    <SpaceWeatherContext.Provider value={{ snapshot, loading, error, refreshing, refresh }}>
      {children}
    </SpaceWeatherContext.Provider>
  );
}

export function useUserPreferences() {
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const raw = localStorage.getItem(PREFS_KEY);
        if (raw) {
          setPrefs({ ...DEFAULT_PREFERENCES, ...JSON.parse(raw) });
        }
      } catch {
        // Ignore storage failures
      } finally {
        setLoaded(true);
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const updatePrefs = useCallback((next: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const updated = { ...prev, ...next };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
      return updated;
    });
  }, []);

  return { prefs, updatePrefs, loaded };
}

export function useSpaceWeatherSnapshot(): SpaceWeatherContextValue {
  const ctx = useContext(SpaceWeatherContext);
  if (!ctx) {
    throw new Error("useSpaceWeatherSnapshot must be used inside SpaceWeatherProvider");
  }
  return ctx;
}

/**
 * Fires browser notifications only for new matching alerts or threshold crossings when explicitly enabled.
 */
export function useAlertNotifications(
  snapshot: SpaceWeatherSnapshot | null,
  prefs: UserPreferences
) {
  useEffect(() => {
    if (!snapshot || !prefs.browserNotificationsEnabled) return;
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    let seenIds: string[] = [];
    try {
      seenIds = JSON.parse(localStorage.getItem(NOTIFIED_KEY) ?? "[]");
    } catch {
      seenIds = [];
    }
    const seenSet = new Set(seenIds);

    const matching = snapshot.events.alerts.filter(
      (a) =>
        prefs.enabledCategories.includes(a.category) &&
        a.severity !== "quiet" &&
        !seenSet.has(a.id)
    );

    const kpNow = snapshot.current.kp?.kp ?? null;
    const kpTriggered = kpNow !== null && kpNow >= prefs.kpAlertThreshold;

    const flareClass = snapshot.current.xrayFlux?.flareClass ?? "";
    const flareRank = flareClass.startsWith("X") ? 3 : flareClass.startsWith("M") ? 2 : flareClass.startsWith("C") ? 1 : 0;
    const minFlareRank = prefs.xrayAlertClass === "X" ? 3 : prefs.xrayAlertClass === "M" ? 2 : 1;
    const xrayTriggered = flareRank >= minFlareRank;

    if (matching.length > 0) {
      const newest = matching[0];
      new Notification(`SOLAR SENTINEL · ${newest.code}`, {
        body: `${newest.title} (${new Date(newest.issueDatetime).toUTCString()})`,
      });
      for (const item of matching) seenSet.add(item.id);
    } else if (kpTriggered && snapshot.current.kp && !seenSet.has(`kp-${snapshot.current.kp.timestamp}`)) {
      new Notification(`SOLAR SENTINEL · Kp ${kpNow.toFixed(1)} Threshold`, {
        body: `Observed Kp reached ${kpNow.toFixed(2)} (threshold ≥ ${prefs.kpAlertThreshold}).`,
      });
      seenSet.add(`kp-${snapshot.current.kp.timestamp}`);
    } else if (xrayTriggered && snapshot.current.xrayFlux && !seenSet.has(`xray-${snapshot.current.xrayFlux.timestamp}`)) {
      new Notification(`SOLAR SENTINEL · Solar Flare ${flareClass}`, {
        body: `GOES X-ray flux reached ${flareClass} (threshold ≥ ${prefs.xrayAlertClass}).`,
      });
      seenSet.add(`xray-${snapshot.current.xrayFlux.timestamp}`);
    }

    if (matching.length > 0 || kpTriggered || xrayTriggered) {
      try {
        localStorage.setItem(NOTIFIED_KEY, JSON.stringify(Array.from(seenSet).slice(-100)));
      } catch {
        // Ignore
      }
    }
  }, [snapshot, prefs]);
}
