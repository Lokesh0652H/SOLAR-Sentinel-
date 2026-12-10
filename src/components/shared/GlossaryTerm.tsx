"use client";

import { HelpCircle } from "lucide-react";
import { useState } from "react";

export interface GlossaryEntry {
  id: string;
  term: string;
  unit?: string;
  plainEnglish: string;
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    id: "kp",
    term: "Planetary Kp Index",
    unit: "0–9 scale",
    plainEnglish:
      "A 0–9 global score measuring how disturbed Earth's magnetic field is over 3 hours. Kp 0–3 is quiet; Kp 5+ (G1–G5) is a geomagnetic storm.",
  },
  {
    id: "wind",
    term: "Solar Wind Speed",
    unit: "km/s",
    plainEnglish:
      "How fast charged particles from the Sun are streaming past satellites at L1 (~1.5M km away). Normal is 300–450 km/s; >600 km/s can stir geomagnetic activity.",
  },
  {
    id: "bz",
    term: "IMF Bt / Bz",
    unit: "nT (nanotesla)",
    plainEnglish:
      "Bt is total magnetic field strength in solar wind; Bz is its north/south tilt. Negative (southward) Bz opens Earth's magnetic shield and fuels storms & auroras.",
  },
  {
    id: "xray",
    term: "GOES X-Ray Flux",
    unit: "W/m² (A/B/C/M/X)",
    plainEnglish:
      "Sunlight X-ray brightness measured by GOES satellites. A/B/C are quiet-to-minor; M and X flares can briefly weaken daytime HF radio.",
  },
  {
    id: "cme",
    term: "Coronal Mass Ejection (CME)",
    unit: "km/s",
    plainEnglish:
      "A giant cloud of magnetized plasma erupted from the Sun. If aimed at Earth, it usually takes 1–4 days to arrive.",
  },
  {
    id: "pfu",
    term: "Proton Flux (pfu)",
    unit: "particles/cm²·s·sr",
    plainEnglish:
      "High-energy solar protons near Earth. Crossing 10 pfu (≥10 MeV) triggers an S1 solar radiation storm watch for satellites and polar aviation.",
  },
  {
    id: "drap",
    term: "D-RAP HF Absorption",
    unit: "MHz",
    plainEnglish:
      "Shows the highest shortwave (HF) radio frequency weakened on Earth's sunlit side during solar X-ray flares.",
  },
  {
    id: "scales",
    term: "NOAA R / S / G Scales",
    unit: "0–5",
    plainEnglish:
      "Official 1–5 severity ratings: R = Radio Blackouts, S = Solar Radiation Storms, G = Geomagnetic Storms.",
  },
];

export function GlossaryTooltip({
  id,
  dark = false,
}: {
  id: GlossaryEntry["id"];
  dark?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY_ENTRIES.find((g) => g.id === id);
  if (!entry) return null;

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        aria-label={`Explain ${entry.term}`}
        className={`inline-flex items-center justify-center rounded-full p-0.5 cursor-pointer transition-colors ${
          dark ? "text-white/70 hover:text-white" : "text-[#686D66] hover:text-[#4D6656]"
        }`}
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div className="absolute left-0 top-6 z-40 w-64 p-3 rounded-xl bg-[#141614] text-[#EAE5D9] border border-white/15 shadow-xl text-left pointer-events-none">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#C5AD8B]">
            {entry.term} {entry.unit ? `(${entry.unit})` : ""}
          </div>
          <p className="text-[11px] text-white/85 mt-1 leading-relaxed font-sans font-normal">
            {entry.plainEnglish}
          </p>
        </div>
      )}
    </span>
  );
}
