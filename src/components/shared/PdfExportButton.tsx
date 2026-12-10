"use client";

import { jsPDF } from "jspdf";
import { Download } from "lucide-react";
import { useState } from "react";
import type { AIAnalysisOutput, SpaceWeatherSnapshot } from "@/types/space-weather";

async function captureChartImages(maxCharts = 2): Promise<string[]> {
  if (typeof document === "undefined") return [];
  const svgs = Array.from(document.querySelectorAll<SVGSVGElement>(".recharts-wrapper svg")).slice(
    0,
    maxCharts
  );
  const images: string[] = [];

  for (const svg of svgs) {
    try {
      const rect = svg.getBoundingClientRect();
      if (rect.width < 120 || rect.height < 80) continue;
      const serializer = new XMLSerializer();
      const svgStr = serializer.serializeToString(svg);
      const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);

      const pngUrl = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(rect.width * 2);
          canvas.height = Math.round(rect.height * 2);
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Canvas unavailable"));
            return;
          }
          ctx.fillStyle = "#1D241B";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/png"));
        };
        img.onerror = () => reject(new Error("SVG render error"));
        img.src = url;
      });

      URL.revokeObjectURL(url);
      images.push(pngUrl);
    } catch {
      // Skip uncapturable SVG gracefully
    }
  }

  return images;
}

export function PdfExportButton({
  title,
  snapshot,
  aiAnalysis,
  label = "Download PDF Report",
}: {
  title: string;
  snapshot: SpaceWeatherSnapshot;
  aiAnalysis?: AIAnalysisOutput | null;
  label?: string;
}) {
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      const chartPngs = await captureChartImages(2);
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      let y = 48;

      const addLine = (text: string, fontSize = 10, color: [number, number, number] = [30, 38, 29]) => {
        doc.setFontSize(fontSize);
        doc.setTextColor(...color);
        const lines = doc.splitTextToSize(text, pageW - 88);
        for (const line of lines) {
          if (y > 760) {
            doc.addPage();
            y = 48;
          }
          doc.text(line, 44, y);
          y += fontSize + 5;
        }
      };

      doc.setFillColor(21, 26, 20);
      doc.rect(0, 0, pageW, 86, "F");
      doc.setTextColor(234, 229, 217);
      doc.setFontSize(16);
      doc.text("SOLAR SENTINEL — SPACE WEATHER INTELLIGENCE", 44, 38);
      doc.setFontSize(9);
      doc.setTextColor(197, 173, 139);
      doc.text(`${title}  |  Generated UTC: ${new Date().toISOString()}`, 44, 60);

      y = 112;
      addLine("1. EXECUTIVE STATUS", 11, [48, 61, 48]);
      addLine(`Headline: ${snapshot.overallHeadline}`, 10);
      addLine(`Snapshot Timestamp (UTC): ${snapshot.generatedAt}`, 9, [90, 95, 85]);
      y += 8;

      addLine("2. LIVE OBSERVED TELEMETRY (NOAA SWPC)", 11, [48, 61, 48]);
      addLine(
        `• Planetary Kp: ${snapshot.current.kp ? `${snapshot.current.kp.kp.toFixed(2)} (${snapshot.current.kp.noaaScale} - ${snapshot.current.kp.classification})` : "Unavailable"} (${snapshot.current.kp?.timestamp ?? "N/A"})`,
        9.5
      );
      addLine(
        `• Solar Wind: ${snapshot.current.solarWind?.speedKmS?.toFixed(0) ?? "N/A"} km/s | Density: ${snapshot.current.solarWind?.densityPerCm3?.toFixed(2) ?? "N/A"} p/cm³ (${snapshot.current.solarWind?.timestamp ?? "N/A"})`,
        9.5
      );
      addLine(
        `• IMF Magnetic Field: Bt ${snapshot.current.magField?.bt?.toFixed(2) ?? "N/A"} nT | Bz ${snapshot.current.magField?.bz?.toFixed(2) ?? "N/A"} nT (${snapshot.current.magField?.timestamp ?? "N/A"})`,
        9.5
      );
      addLine(
        `• GOES X-Ray Flux: ${snapshot.current.xrayFlux?.flareClass ?? "N/A"} (${snapshot.current.xrayFlux?.fluxLong?.toExponential(2) ?? "N/A"} W/m²)`,
        9.5
      );
      y += 8;

      if (chartPngs.length > 0) {
        addLine("3. CAPTURED TELEMETRY CHARTS", 11, [48, 61, 48]);
        for (const png of chartPngs) {
          if (y + 150 > 760) {
            doc.addPage();
            y = 48;
          }
          doc.addImage(png, "PNG", 44, y, pageW - 88, 138);
          y += 150;
        }
      }

      addLine(chartPngs.length > 0 ? "4. DETERMINISTIC SIX-DOMAIN IMPACT ASSESSMENT" : "3. DETERMINISTIC SIX-DOMAIN IMPACT ASSESSMENT", 11, [48, 61, 48]);
      for (const imp of snapshot.impacts) {
        addLine(
          `${imp.title} [${imp.level.toUpperCase()} · Confidence: ${imp.confidence}] — ${imp.statusLabel}`,
          10,
          [25, 32, 24]
        );
        addLine(imp.summary, 9, [65, 70, 62]);
        addLine(`Limitation: ${imp.limitations}`, 8.5, [110, 105, 90]);
        y += 4;
      }

      if (aiAnalysis) {
        y += 6;
        addLine(`INTELLIGENCE SYNTHESIS (${aiAnalysis.modelUsed})`, 11, [48, 61, 48]);
        addLine(aiAnalysis.summary, 9.5);
        addLine(`Limitations: ${aiAnalysis.limitations}`, 8.5, [110, 105, 90]);
      }

      y += 8;
      addLine("OFFICIAL SOURCE CITATIONS", 11, [48, 61, 48]);
      for (const h of snapshot.health.filter((s) => s.status === "ok").slice(0, 8)) {
        addLine(`• ${h.name} (${h.provider}): ${h.url} [Source UTC: ${h.sourceTimestamp ?? "N/A"}]`, 8.5, [70, 75, 68]);
      }

      const fileName = `solar-sentinel-report-${new Date().toISOString().slice(0, 10)}.pdf`;
      doc.save(fileName);
    } finally {
      setExporting(false);
    }
  }

  return (
    <button
      onClick={() => void handleExport()}
      disabled={exporting}
      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-full bg-[#141614] text-white hover:bg-[#4D6656] transition-colors cursor-pointer disabled:opacity-50"
    >
      <Download className="w-3.5 h-3.5 text-[#F4F0E6]" />
      {exporting ? "Compiling PDF..." : label}
    </button>
  );
}
