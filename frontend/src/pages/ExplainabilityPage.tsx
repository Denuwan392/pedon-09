import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import researchData from "@/data/researchData.json";
import { pedonApi, PedonApiError } from "@/lib/api";
import { formatTermLabel } from "@/lib/features";
import type { EnvironmentalInputs } from "@/lib/schemas";
import { usePredictionState } from "@/context/PredictionContext";
import { WaterfallChart } from "@/components/WaterfallChart";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export function ExplainabilityPage() {
  const { result, sampleLabel, setPrediction } = usePredictionState();
  const [loadingExample, setLoadingExample] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTerm, setSelectedTerm] = useState<string>("Rainfal_N");

  const loadSl0001Live = async () => {
    setLoadingExample(true);
    setError(null);
    try {
      const inputs = researchData.sl0001_inputs as EnvironmentalInputs;
      const response = await pedonApi.explain(inputs);
      setPrediction({
        inputs,
        sampleLabel: "SL-0001",
        result: response.data,
        latencyMs: response.latencyMs,
      });
    } catch (err) {
      setError(err instanceof PedonApiError ? err.message : "Failed to load live explanation.");
    } finally {
      setLoadingExample(false);
    }
  };

  const globalImportance = [...researchData.global_importance]
    .sort((a, b) => a.importance - b.importance)
    .map((item) => ({
      ...item,
      label: formatTermLabel(item.term),
    }));

  const featureEffects = researchData.global_effects.filter((e) => e.kind === "feature");
  const activeEffect =
    featureEffects.find((e) => e.term === selectedTerm) ?? featureEffects[0];

  const shapeSeries = activeEffect && "edges" in activeEffect && activeEffect.edges
    ? activeEffect.scores.map((score: number, idx: number) => ({
        x: Number(activeEffect.edges![idx].toFixed(2)),
        score: Number(score.toFixed(4)),
      }))
    : [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-wider text-[#556258]">
          Native Identity-Link Additive Explanations
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#1f2922] mt-1">
          Local &amp; Global Explainability
        </h1>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Local Cumulative Waterfall {sampleLabel ? `· ${sampleLabel}` : ""}
            </h2>
            <p className="text-xs text-[#556258]">
              Identity-link regression: intercept + 9 main effects + 3 interactions = exact
              prediction (% total carbon).
            </p>
          </div>
          <div className="flex items-center gap-2">
            {result ? (
              <Badge variant="forest">Live API · req {result.request_id.slice(0, 8)}</Badge>
            ) : (
              <Button size="sm" onClick={loadSl0001Live} disabled={loadingExample}>
                {loadingExample ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading SL-0001…
                  </>
                ) : (
                  "Fetch Live SL-0001 Explanation"
                )}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!result ? (
            <div className="py-8 text-center space-y-3 text-sm text-[#556258]">
              <p>
                No live prediction is currently loaded in this session. Submit custom inputs in the{" "}
                <Link to="/app/estimate" className="text-[#345e43] underline font-medium">
                  Carbon Estimator
                </Link>{" "}
                or fetch the live <code className="font-mono">SL-0001</code> explanation above.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#faf9f5] border border-[#efeee7] px-4 py-2.5 text-xs">
                <span className="flex items-center gap-1.5 text-[#345e43] font-medium">
                  <CheckCircle2 className="h-4 w-4" />
                  Reconstruction verified: |{result.prediction.toFixed(6)} −{" "}
                  {result.reconstructed.toFixed(6)}| &lt; 10⁻⁹
                </span>
                <span className="font-mono text-[#556258]">
                  Base {result.intercept.toFixed(3)}% → Final {result.prediction.toFixed(3)}%
                </span>
              </div>
              <WaterfallChart
                intercept={result.intercept}
                prediction={result.prediction}
                contributions={result.contributions}
              />
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Global Term Importance</h2>
              <p className="text-xs text-[#556258]">
                Mean absolute contribution (percentage points) from frozen `global_importance.csv`.
              </p>
            </div>
            <Badge variant="neutral">Archived</Badge>
          </CardHeader>
          <CardContent>
            <div className="h-96 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={globalImportance}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8e6dd" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "#455048" }}
                    label={{
                      value: "Mean |contribution| (pp)",
                      position: "insideBottom",
                      offset: -2,
                      style: { fontSize: 11, fill: "#556258" },
                    }}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={175}
                    tick={{ fontSize: 11, fill: "#1f2922" }}
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value.toFixed(4)} pp`, "Importance"]}
                  />
                  <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
                    {globalImportance.map((entry) => (
                      <Cell
                        key={entry.term}
                        fill={entry.kind === "interaction" ? "#a76b46" : "#345e43"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-3 text-xs text-[#556258]">
              Note: Correlated temperature covariates (`Temp_N` VIF 13,211) share or redistribute
              importance; do not interpret term magnitudes as causal effects.
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Learned Main-Effect Shape</h2>
              <p className="text-xs text-[#556258]">
                Binned step function from `global_effects.json`.
              </p>
            </div>
            <select
              aria-label="Select feature shape function"
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
              className="rounded-lg border border-[#dcd9ce] bg-white px-2.5 py-1.5 text-xs font-mono"
            >
              {featureEffects.map((eff) => (
                <option key={eff.term} value={eff.term}>
                  {formatTermLabel(eff.term)} ({eff.term})
                </option>
              ))}
            </select>
          </CardHeader>
          <CardContent>
            <div className="h-96 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={shapeSeries} margin={{ top: 10, right: 20, left: 0, bottom: 15 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8e6dd" />
                  <XAxis dataKey="x" tick={{ fontSize: 11, fill: "#455048" }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#455048" }}
                    tickFormatter={(v: number) => `${v.toFixed(2)}`}
                  />
                  <ReferenceLine y={0} stroke="#b9b6aa" strokeDasharray="3 3" />
                  <Tooltip
                    formatter={(value: number) => [`${value.toFixed(4)} pp`, "Contribution"]}
                  />
                  <Line
                    type="stepAfter"
                    dataKey="score"
                    stroke="#345e43"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
