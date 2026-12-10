"use client";

import { ExternalLink, Send } from "lucide-react";
import { useState } from "react";
import { AI_HUB_TABS, HubTabs } from "@/components/shared/HubTabs";
import { PanelHeader } from "@/components/shared/UiPrimitives";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  citations?: Array<{ source: string; timestamp: string; value: string; url: string }>;
  mode?: string;
  notice?: string;
}

const SUGGESTED_QUESTIONS = [
  "Is geomagnetic activity elevated right now, and what could it affect?",
  "What does today's IMF Bz and solar wind speed mean for satellites?",
  "Are there any active NOAA radio blackout or electron flux alerts?",
  "Could auroras be visible at mid-latitudes tonight?",
];

function cleanLatexTokens(text: string): string {
  return text
    .replace(/\$\$([^$]+)\$\$/g, "$1")
    .replace(/\$([^$]+)\$/g, "$1")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\\mathrm\{([^}]+)\}/g, "$1")
    .replace(/\\ge/g, "≥")
    .replace(/\\le/g, "≤")
    .replace(/\\times/g, "×")
    .replace(/\\approx/g, "≈")
    .replace(/_\{?([a-zA-Z0-9]+)\}?/g, "$1");
}

function renderFormattedInline(text: string) {
  const cleaned = cleanLatexTokens(text);
  const parts = cleaned.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[#161817]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="px-1 py-0.5 rounded bg-white text-[#4D6656] font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  return (
    <div className="space-y-1.5 text-sm text-[#161817] leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="text-[#4D6656] mt-0.5">•</span>
              <span>{renderFormattedInline(trimmed.replace(/^[-*•]\s+/, ""))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderFormattedInline(trimmed)}</p>;
      })}
    </div>
  );
}

export default function CopilotPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "I am SOLAR SENTINEL's evidence-grounded Copilot. Ask about current solar flares, Kp index, IMF Bz, GPS/satellite/radio impacts, or active NOAA warnings—every answer cites live UTC observations.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q || loading) return;

    const history = messages
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, { role: "user", content: q }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, history }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Copilot request failed");

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: json.answer,
          citations: json.citations,
          mode: json.modelUsed,
          notice: json.notice,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Error reaching intelligence service: ${err instanceof Error ? err.message : "Unknown error"}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <HubTabs tabs={AI_HUB_TABS} />
      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="Feature 19 · Grounded Conversational Assistant"
          title="SOLAR SENTINEL Intelligence Copilot"
          source="Live NOAA SWPC + Rules Engine + Gemini"
        />

        <div className="flex flex-wrap gap-2 mb-4">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => ask(q)}
              disabled={loading}
              className="px-2.5 py-1 rounded bg-[#F7F7F4] border border-black/10 text-[11px] text-[#4D6656] hover:border-[#4D6656]/50 cursor-pointer text-left"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1 mb-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-2xl ${
                m.role === "user"
                  ? "bg-[#E8F1EB] text-[#161817] border border-[#4D6656]/20 ml-8"
                  : "bg-[#F7F7F4] border border-black/6 mr-4"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase text-[#4D6656] mb-1.5">
                <span>{m.role === "user" ? "Operator Query" : "Solar Sentinel Copilot"}</span>
                {m.mode && <span className="text-[#4D6656]">{m.mode}</span>}
              </div>

              {m.notice && (
                <div className="p-2 mb-2 rounded bg-[#C5AD8B]/10 border border-[#C5AD8B]/25 text-[11px] font-mono text-[#4D6656]">
                  {m.notice}
                </div>
              )}

              <FormattedMessage content={m.content} />

              {m.citations && m.citations.length > 0 && (
                <div className="mt-3 pt-2 border-t border-[rgba(145,161,135,0.14)] space-y-1">
                  <div className="text-[10px] font-mono uppercase text-[#686D66]">
                    Supporting Telemetry Citations
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {m.citations.map((c, ci) => (
                      <a
                        key={ci}
                        href={c.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-black/10 text-[10px] font-mono text-[#4D6656] hover:underline"
                      >
                        {c.value} ({c.timestamp.slice(11, 19)}Z) <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="p-3 rounded bg-[#F7F7F4] border border-black/8 text-xs font-mono text-[#4D6656] animate-pulse">
              Retrieving live NOAA evidence and composing response...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about current Kp, Bz, GPS scintillation, HF radio blackouts, or CMEs..."
            className="flex-1 px-3.5 py-2.5 rounded bg-[#F7F7F4] border border-black/10 text-sm text-[#161817] placeholder:text-[#686D66]/60 focus:outline-none focus:border-[#C5AD8B]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-[#4D6656] text-white border border-[#4D6656]/40 text-xs font-mono uppercase cursor-pointer hover:bg-[#3d5245] disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5 text-[#4D6656]" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
