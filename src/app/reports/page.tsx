"use client";

import { Check, FileText, Share2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { HubTabs, PLATFORM_HUB_TABS } from "@/components/shared/HubTabs";
import { PdfExportButton } from "@/components/shared/PdfExportButton";
import {
  EmptyPanel,
  ErrorPanel,
  LoadingPanel,
  PanelHeader,
  SeverityBadge,
} from "@/components/shared/UiPrimitives";
import type { SeverityLevel } from "@/config/theme";
import type { SavedReportRecord } from "@/types/space-weather";

interface ReportSummaryItem {
  id: string;
  title: string;
  createdAt: string;
  snapshotTimestamp: string;
  overallSeverity: SeverityLevel;
  summary: string;
}

function ReportsContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id");
  const initialToken = searchParams.get("r");

  const [reports, setReports] = useState<ReportSummaryItem[]>([]);
  const [activeReport, setActiveReport] = useState<SavedReportRecord | null>(null);
  const [activeShareToken, setActiveShareToken] = useState<string | null>(null);
  const [titleInput, setTitleInput] = useState("");
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadList = async () => {
    try {
      const res = await fetch("/api/reports/generate", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setReports(json.reports ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadReportById = async (id: string, token?: string | null) => {
    setError(null);
    const qs = token ? `?r=${encodeURIComponent(token)}` : "";
    const res = await fetch(`/api/reports/${encodeURIComponent(id)}${qs}`, { cache: "no-store" });
    if (!res.ok) {
      setError(`Report '${id}' could not be loaded.`);
      return;
    }
    const json = await res.json();
    setActiveReport(json.report);
    setActiveShareToken(json.shareToken ?? token ?? null);
  };

  useEffect(() => {
    const id = setTimeout(() => {
      void loadList();
      if (initialId) {
        void loadReportById(initialId, initialToken);
      }
    }, 0);
    return () => clearTimeout(id);
  }, [initialId, initialToken]);

  const generateNewReport = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: titleInput.trim() || undefined,
          includeAi: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to generate report");
      setActiveReport(json.report);
      setActiveShareToken(json.shareToken ?? null);
      setTitleInput("");
      await loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  const copyShareUrl = async (id: string) => {
    const tokenPart = activeShareToken ? `&r=${encodeURIComponent(activeShareToken)}` : "";
    const shareUrl = `${window.location.origin}/reports?id=${encodeURIComponent(id)}${tokenPart}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="space-y-6">
      <HubTabs tabs={PLATFORM_HUB_TABS} />
      <div className="sentinel-panel p-5 space-y-4">
        <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
          Features 37 & 40 · Exportable PDF & Shareable Reports
        </div>
        <h1 className="text-2xl font-semibold text-[#161817]">
          Intelligence Reports & Provenance Archive
        </h1>

        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            placeholder="Optional report title (e.g. Shift Handover Solar Watch)..."
            className="flex-1 min-w-[240px] px-3 py-2 rounded bg-[#F7F7F4] border border-black/10 text-xs text-[#161817] focus:outline-none focus:border-[#C5AD8B]"
          />
          <button
            onClick={generateNewReport}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#4D6656] text-white border border-[#4D6656]/45 text-xs font-mono uppercase text-[#161817] hover:bg-[#3d5245] cursor-pointer disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5 text-[#4D6656]" />
            {generating ? "Compiling Snapshot & AI..." : "Create Shareable Snapshot Report"}
          </button>
        </div>
      </div>

      {error && <ErrorPanel message={error} />}

      {activeReport && (
        <div className="sentinel-panel p-6 space-y-5">
          <PanelHeader
            eyebrow={`Shareable Report ID: ${activeReport.id}`}
            title={activeReport.title}
            source="Snapshot & Deterministic Rules Archive"
            timestamp={activeReport.snapshotTimestamp}
            rightSlot={
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge level={activeReport.overallSeverity} />
                <button
                  onClick={() => copyShareUrl(activeReport.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#EFEFE9] border border-black/10 text-xs font-mono text-[#161817] cursor-pointer"
                >
                  {copiedId === activeReport.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#4D6656]" /> Link Copied
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5 text-[#4D6656]" /> Copy Share URL
                    </>
                  )}
                </button>
                <PdfExportButton
                  title={activeReport.title}
                  snapshot={activeReport.snapshot}
                  aiAnalysis={activeReport.aiAnalysis}
                />
              </div>
            }
          />

          <div className="sentinel-sandstone-card p-4 text-sm text-[#161817] leading-relaxed">
            {activeReport.summary}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeReport.snapshot.impacts.map((imp) => (
              <div key={imp.domain} className="sentinel-elevated p-3.5">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-medium text-[#161817]">{imp.title}</span>
                  <SeverityBadge level={imp.level} />
                </div>
                <p className="text-xs text-[#686D66] line-clamp-3">{imp.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="Persisted Archive"
          title={`Saved Shareable Reports (${reports.length})`}
        />
        {loading ? (
          <LoadingPanel label="Loading saved reports..." />
        ) : reports.length === 0 ? (
          <EmptyPanel message="No saved reports yet. Click 'Create Shareable Snapshot Report' above to archive current live telemetry." />
        ) : (
          <div className="space-y-2.5">
            {reports.map((r) => (
              <div
                key={r.id}
                className="p-3.5 rounded bg-[#F7F7F4] border border-black/8 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-mono text-[#4D6656]">
                    {r.id} · Snapshot {r.snapshotTimestamp.slice(0, 19)}Z
                  </div>
                  <div className="text-sm font-medium text-[#161817] mt-0.5">{r.title}</div>
                </div>
                <div className="flex items-center gap-2">
                  <SeverityBadge level={r.overallSeverity} />
                  <button
                    onClick={() => loadReportById(r.id)}
                    className="px-3 py-1 rounded bg-[#4D6656] text-white text-xs font-mono text-[#161817] cursor-pointer"
                  >
                    Open Report
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading report workspace..." />}>
      <ReportsContent />
    </Suspense>
  );
}
