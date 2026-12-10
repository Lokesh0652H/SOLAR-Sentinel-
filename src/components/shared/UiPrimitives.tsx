import { THEME_TOKENS, type SeverityLevel } from "@/config/theme";

export function SeverityBadge({
  level,
  label,
}: {
  level: SeverityLevel;
  label?: string;
}) {
  const token = THEME_TOKENS.severity[level] ?? THEME_TOKENS.severity.unavailable;
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider rounded-full whitespace-nowrap"
      style={{
        color: token.color,
        backgroundColor: token.bg,
        border: `1px solid ${token.border}`,
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: token.color }}
      />
      {label ?? token.label}
    </span>
  );
}

export function PanelHeader({
  eyebrow,
  title,
  source,
  timestamp,
  cadenceNote,
  rightSlot,
}: {
  eyebrow?: string;
  title: string;
  source?: string;
  timestamp?: string | null;
  cadenceNote?: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 mb-4 border-b border-black/6">
      <div>
        {eyebrow && (
          <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#4D6656] mb-1">
            {eyebrow}
          </div>
        )}
        <h2 className="text-base font-semibold tracking-tight text-[#161817]">{title}</h2>
        {(source || timestamp) && (
          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-mono text-[#686D66]">
            {source && <span>{source}</span>}
            {source && timestamp && <span>·</span>}
            {timestamp && <span>{new Date(timestamp).toISOString().replace("T", " ").slice(0, 19)}Z</span>}
          </div>
        )}
        {cadenceNote && (
          <div className="mt-1 text-[10px] font-mono text-[#4D6656]">
            Cadence: {cadenceNote}
          </div>
        )}
      </div>
      {rightSlot && <div className="flex items-center gap-2">{rightSlot}</div>}
    </div>
  );
}

export function LoadingPanel({ label = "Loading scientific telemetry..." }: { label?: string }) {
  return (
    <div className="sentinel-panel p-6 flex flex-col gap-3 animate-pulse">
      <div className="h-3 w-36 bg-black/8 rounded-full" />
      <div className="h-5 w-64 bg-black/6 rounded-full" />
      <div className="h-44 w-full bg-[#F7F7F4] border border-black/5 rounded-xl flex items-center justify-center text-xs font-mono text-[#686D66]">
        {label}
      </div>
    </div>
  );
}

export function ErrorPanel({
  title = "Telemetry Feed Unavailable",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="sentinel-panel p-5 border-[#B84339]/30 bg-[#FADCD9]/40">
      <div className="text-xs font-mono uppercase tracking-wider text-[#9E2F26] mb-1">
        {title}
      </div>
      <p className="text-sm text-[#161817] mb-3">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-3.5 py-1.5 text-xs font-mono uppercase tracking-wider rounded-full bg-[#141614] text-white hover:bg-[#4D6656] transition-colors cursor-pointer"
        >
          Retry Telemetry Fetch
        </button>
      )}
    </div>
  );
}

export function EmptyPanel({ message }: { message: string }) {
  return (
    <div className="sentinel-panel p-6 text-center text-xs font-mono text-[#686D66]">
      {message}
    </div>
  );
}
