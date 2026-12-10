import { HubTabs, PLATFORM_HUB_TABS } from "@/components/shared/HubTabs";
import { PanelHeader } from "@/components/shared/UiPrimitives";

export default function AboutPage() {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <HubTabs tabs={PLATFORM_HUB_TABS} />
      <div className="sentinel-panel p-6">
        <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#4D6656]">
          Scientific Integrity · Open-Source Assets · Licensing
        </div>
        <h1 className="text-2xl font-semibold text-[#161817] mt-1">
          SOLAR SENTINEL Methodology & Asset Attribution
        </h1>
        <p className="text-sm text-[#686D66] mt-2 leading-relaxed">
          SOLAR SENTINEL transforms live solar and geomagnetic observations into understandable, evidence-grounded intelligence about their potential impact on Earth—without exaggerating risk or claiming unverified outages.
        </p>
      </div>

      <div className="sentinel-panel p-5 space-y-3 text-xs text-[#686D66] leading-relaxed">
        <PanelHeader
          eyebrow="Architecture Principle"
          title="Deterministic Rules Engine First, Gemini AI Second"
        />
        <p>
          1. <strong className="text-[#161817]">Observations vs. Forecasts:</strong> Observed planetary Kp, RTSW plasma/IMF, and GOES X-ray flux are strictly separated from 3-day NOAA forecasts, OVATION ovals, and WSA-Enlil propagation models.
        </p>
        <p>
          2. <strong className="text-[#161817]">Deterministic Risk Engine:</strong> Every impact score (GPS, Satellites, HF Radio, Aviation, Power Grid, Aurora) is computed by deterministic rules over NOAA/GOES thresholds (`src/lib/risk-engine/impact-engine.ts`), never hallucinated by an LLM.
        </p>
        <p>
          3. <strong className="text-[#161817]">Missing Data Policy:</strong> Unavailable feeds are surfaced transparently in Data Health and domain limitations—never silently treated as zero risk.
        </p>
      </div>

      <div className="sentinel-panel p-5 space-y-3 text-xs text-[#686D66] leading-relaxed">
        <PanelHeader
          eyebrow="PromptWars × 7Blocks · Agentic Engineering"
          title="Built with Google Antigravity & Structured Prompt Engineering"
          source="/docs/PROMPT-LOG.md"
        />
        <p>
          1. <strong className="text-[#161817]">Google Antigravity Workflow:</strong> SOLAR SENTINEL was architected, implemented, verified, and deployed end-to-end inside <strong className="text-[#161817]">Google Antigravity</strong> across 7 engineering phases and 30 structured system prompts documented in{" "}
          <a
            href="https://github.com/Lokesh0652H/SOLAR-Sentinel-/blob/main/docs/PROMPT-LOG.md"
            target="_blank"
            rel="noreferrer"
            className="text-[#2F5D43] underline underline-offset-2"
          >
            docs/PROMPT-LOG.md
          </a>.
        </p>
        <p>
          2. <strong className="text-[#161817]">Multi-Model Gemini Resilience:</strong> Server-side AI routes (<code className="font-mono text-[#161817]">/api/ai/analyze</code>, <code className="font-mono text-[#161817]">/api/ai/chat</code>, <code className="font-mono text-[#161817]">/api/ai/briefing</code>) use Zod-validated structured JSON outputs and an automatic Gemini Flash fallback cascade before gracefully degrading to deterministic rules-engine output.
        </p>
        <p>
          3. <strong className="text-[#161817]">Live Verification:</strong> TypeScript strict checking, scientific unit tests, ESLint, Next.js production build, and live browser QA were executed within Antigravity prior to Vercel deployment.
        </p>
      </div>

      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="Open-Source-First 3D Strategy"
          title="Verified 3D Models & Texture Attribution Inventory"
          source="/docs/ASSET-CREDITS.md"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="border-b border-black/10 text-[#4D6656]">
                <th className="py-2 pr-4">Asset</th>
                <th className="py-2 pr-4">Origin & Author</th>
                <th className="py-2 pr-4">License / Terms</th>
                <th className="py-2">Format & Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(145,161,135,0.12)] text-[#161817]">
              <tr>
                <td className="py-2.5 pr-4">Earth_1_12756.glb</td>
                <td className="py-2.5 pr-4 text-[#686D66]">NASA / JPL-Caltech</td>
                <td className="py-2.5 pr-4 text-[#4D6656]">NASA Media Usage Guidelines (Public Domain / Attribution)</td>
                <td className="py-2.5 text-[#686D66]">GLB · Interactive Earth</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">Sun_1_1391000.glb</td>
                <td className="py-2.5 pr-4 text-[#686D66]">NASA Science 3D Resources</td>
                <td className="py-2.5 pr-4 text-[#4D6656]">NASA Media Usage Guidelines</td>
                <td className="py-2.5 text-[#686D66]">GLB · Solar Surface</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">Terra.glb</td>
                <td className="py-2.5 pr-4 text-[#686D66]">NASA Science / Terra Mission</td>
                <td className="py-2.5 pr-4 text-[#4D6656]">NASA Media Usage Guidelines</td>
                <td className="py-2.5 text-[#686D66]">GLB · LEO Satellite Context</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4">2K Earth & Sun Textures</td>
                <td className="py-2.5 pr-4 text-[#686D66]">Solar System Scope</td>
                <td className="py-2.5 pr-4 text-[#4D6656]">CC BY 4.0 (Attribution Provided)</td>
                <td className="py-2.5 text-[#686D66]">JPG · WebGL Fallback Textures</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
