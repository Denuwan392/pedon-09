import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Database, GitBranch, Layers, ShieldCheck } from "lucide-react";
import researchData from "@/data/researchData.json";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export function LandingPage() {
  const metrics = researchData.release.recorded_evaluation_metrics;

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#1f2922]">
      <header className="border-b border-[#e5e3da] bg-[#faf9f5]/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#345e43] text-white shrink-0">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight whitespace-nowrap">
              PEDON-09
            </span>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/app" className="hidden sm:inline-block text-[#455048] hover:text-[#1f2922] font-medium whitespace-nowrap">
              Research Workspace
            </Link>
            <Link to="/app/estimate">
              <Button size="sm" className="whitespace-nowrap">Start Estimating</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <Badge variant="forest">
                CM3720 Environmental Intelligence · Azure Container Apps
              </Badge>
              <h1 className="font-display text-4xl font-semibold tracking-tight text-[#1f2922] sm:text-5xl leading-[1.12]">
                Explainable topsoil carbon intelligence for Sri Lankan paddy ecosystems.
              </h1>
              <p className="text-base sm:text-lg text-[#455048] leading-relaxed max-w-2xl">
                PEDON-09 pairs a frozen Explainable Boosting Machine (
                <code className="text-sm font-mono text-[#294b35]">ebm_interactions_3</code>) with
                live Azure cloud inference to estimate 0–15 cm topsoil total carbon concentration
                (%) from nine terrain, climate, and vegetation covariates—exposing exact additive
                term contributions for every prediction.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/app/estimate">
                  <Button size="lg">
                    Start Estimating
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link to="/app">
                  <Button variant="outline" size="lg">
                    Explore Research Dashboard
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-6 sm:grid-cols-4 border-t border-[#e5e3da]">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#556258]">Eval R² (n=99)</p>
                  <p className="font-mono text-2xl font-semibold text-[#1f2922] mt-1">
                    {metrics.r2.toFixed(4)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#556258]">Eval RMSE</p>
                  <p className="font-mono text-2xl font-semibold text-[#1f2922] mt-1">
                    {metrics.rmse.toFixed(4)} <span className="text-xs font-normal">pp</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#556258]">Split (Cal / Eval)</p>
                  <p className="font-mono text-2xl font-semibold text-[#1f2922] mt-1">888 / 99</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#556258]">Predictors</p>
                  <p className="font-mono text-2xl font-semibold text-[#1f2922] mt-1">9 + 3 int.</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#dcd9ce] bg-white p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between border-b border-[#efeee7] pb-3">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#556258]">
                    Pedon Profile · 0–15 cm Topsoil
                  </span>
                  <Badge variant="neutral">Identity Link</Badge>
                </div>

                <svg
                  viewBox="0 0 360 190"
                  className="w-full h-auto rounded-lg border border-[#efeee7] bg-[#faf9f5]"
                  role="img"
                  aria-label="Schematic of Sri Lankan paddy topsoil sampling horizon and topographic contour lines"
                >
                  <path
                    d="M0 48 Q90 22 180 42 T360 36 L360 80 L0 80 Z"
                    fill="#345e43"
                    fillOpacity="0.12"
                  />
                  <path
                    d="M0 48 Q90 22 180 42 T360 36"
                    fill="none"
                    stroke="#345e43"
                    strokeWidth="2"
                  />
                  <rect x="0" y="80" width="360" height="54" fill="#a76b46" fillOpacity="0.18" />
                  <line x1="0" y1="80" x2="360" y2="80" stroke="#865232" strokeDasharray="4 4" />
                  <rect x="0" y="134" width="360" height="56" fill="#dcd9ce" fillOpacity="0.45" />
                  <text x="16" y="104" fontSize="11" fill="#1f2922" fontFamily="monospace">
                    0–15 cm Topsoil Horizon (TC1, % dry mass)
                  </text>
                  <text x="16" y="122" fontSize="10" fill="#556258" fontFamily="sans-serif">
                    Dry combustion laboratory reference · Paranavithana et al.
                  </text>
                  <text x="16" y="164" fontSize="10" fill="#556258" fontFamily="sans-serif">
                    Subsoil (&gt;15 cm) — outside PEDON-09 measurement scope
                  </text>
                </svg>

                <div className="space-y-2.5 text-sm text-[#455048]">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#345e43] mt-0.5 shrink-0" />
                    <span>
                      Exact additive reconstruction: base intercept + 9 main effects + 3 pairwise
                      interactions.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-[#345e43] mt-0.5 shrink-0" />
                    <span>
                      SHA-256 verified frozen artifact (<code className="text-xs">31b939c5…</code>)
                      served via Azure Container Apps.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Database className="h-4 w-4 text-[#345e43] mt-0.5 shrink-0" />
                    <span>
                      Original 888/99 split preserved; 5-fold coordinate-block CV within
                      calibration.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <GitBranch className="h-4 w-4 text-[#345e43] mt-0.5 shrink-0" />
                    <span>
                      No mock predictions or silent fallbacks—every estimate comes live from the
                      FastAPI service.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-[#e5e3da] bg-[#f2f0e8]/55 py-10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-[#556258]">
            <p>
              <strong>Responsible-use notice:</strong> Research prototype for Sri Lankan paddy
              environments. Total carbon (%) includes organic and inorganic forms and does not
              replace laboratory measurements or quantify soil carbon stocks.
            </p>
            <p className="font-mono shrink-0">CC BY 4.0 · Mendeley Data V3</p>
          </div>
        </section>
      </main>
    </div>
  );
}
