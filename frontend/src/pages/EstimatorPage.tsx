import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import researchData from "@/data/researchData.json";
import { pedonApi, PedonApiError } from "@/lib/api";
import { FEATURE_METADATA, type FeatureKey } from "@/lib/features";
import { EnvironmentalInputsSchema, type EnvironmentalInputs } from "@/lib/schemas";
import { usePredictionState } from "@/context/PredictionContext";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

const DEFAULT_INPUTS: EnvironmentalInputs = researchData.sl0001_inputs as EnvironmentalInputs;

export function EstimatorPage() {
  const { result, latencyMs, setPrediction, clearPrediction } = usePredictionState();
  const [selectedPreset, setSelectedPreset] = useState<string>("SL-0001");
  const [formValues, setFormValues] = useState<Record<FeatureKey, string>>(() =>
    Object.fromEntries(
      FEATURE_METADATA.map((f) => [f.key, String(DEFAULT_INPUTS[f.key])]),
    ) as Record<FeatureKey, string>,
  );
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadPreset = (sampleId: string) => {
    clearPrediction();
    setFieldError(null);
    setApiError(null);
    setSelectedPreset(sampleId);
    const preset = researchData.preset_samples.find((s) => s.sample_id === sampleId);
    if (!preset) return;
    const next = Object.fromEntries(
      FEATURE_METADATA.map((f) => [f.key, String(preset[f.key as keyof typeof preset])]),
    ) as Record<FeatureKey, string>;
    setFormValues(next);
  };

  const handleInputChange = (key: FeatureKey, rawValue: string) => {
    setFormValues((prev) => ({ ...prev, [key]: rawValue }));
    setSelectedPreset("custom");
    setFieldError(null);
    setApiError(null);
    if (result) {
      clearPrediction();
    }
  };

  const handleReset = () => {
    loadPreset("SL-0001");
  };

  const submitEstimation = async (e?: FormEvent) => {
    e?.preventDefault();
    setFieldError(null);
    setApiError(null);

    const numericCandidate: Record<string, number> = {};
    for (const meta of FEATURE_METADATA) {
      const trimmed = formValues[meta.key].trim();
      if (trimmed === "") {
        setFieldError(`${meta.label} (${meta.key}) is required.`);
        return;
      }
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed)) {
        setFieldError(`${meta.label} (${meta.key}) must be a finite number.`);
        return;
      }
      numericCandidate[meta.key] = parsed;
    }

    const validated = EnvironmentalInputsSchema.safeParse(numericCandidate);
    if (!validated.success) {
      setFieldError(validated.error.issues[0]?.message ?? "Invalid environmental inputs.");
      return;
    }

    setIsSubmitting(true);
    clearPrediction();

    try {
      const response = await pedonApi.explain(validated.data);
      setPrediction({
        inputs: validated.data,
        sampleLabel: selectedPreset === "custom" ? "Custom inputs" : selectedPreset,
        result: response.data,
        latencyMs: response.latencyMs,
      });
    } catch (error) {
      if (error instanceof PedonApiError) {
        setApiError(error.message);
      } else {
        setApiError("Unexpected error communicating with the Azure inference API.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const grouped = (["Terrain", "Climate", "Vegetation"] as const).map((cat) => ({
    category: cat,
    items: FEATURE_METADATA.filter((f) => f.category === cat),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#556258]">
            Live Azure Container Apps Inference
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1f2922] mt-1">
            Topsoil Carbon Estimator
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="preset-select" className="text-xs font-medium text-[#556258]">
            Calibration preset:
          </label>
          <select
            id="preset-select"
            value={selectedPreset}
            onChange={(e) => {
              if (e.target.value !== "custom") loadPreset(e.target.value);
            }}
            className="rounded-lg border border-[#dcd9ce] bg-white px-3 py-1.5 text-sm font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345e43]"
          >
            {researchData.preset_samples.map((s) => (
              <option key={s.sample_id} value={s.sample_id}>
                {s.sample_id} (Zone {s.Zone}, Obs {s.TC1.toFixed(2)}%)
              </option>
            ))}
            {selectedPreset === "custom" && <option value="custom">Custom modified inputs</option>}
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={submitEstimation} className="lg:col-span-7 space-y-5" noValidate>
          {grouped.map(({ category, items }) => (
            <Card key={category}>
              <CardHeader className="py-3">
                <h2 className="font-display text-base font-semibold">{category} Covariates</h2>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                {items.map((meta) => (
                  <div key={meta.key} className="space-y-1">
                    <label
                      htmlFor={`input-${meta.key}`}
                      className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-sm font-medium text-[#1f2922]"
                    >
                      <span>{meta.label}</span>
                      <span className="font-mono text-[11px] text-[#556258] shrink-0">
                        {meta.key} · {meta.unit}
                      </span>
                    </label>
                    <input
                      id={`input-${meta.key}`}
                      type="number"
                      step="any"
                      value={formValues[meta.key]}
                      onChange={(e) => handleInputChange(meta.key, e.target.value)}
                      className="w-full rounded-lg border border-[#dcd9ce] bg-[#faf9f5] px-3 py-2 font-mono text-sm text-[#1f2922] focus:border-[#345e43] focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345e43]/30"
                    />
                    <p className="text-[11px] text-[#556258]">
                      Cal range: {meta.bounds.min.toFixed(2)} – {meta.bounds.max.toFixed(2)}{" "}
                      {meta.unit}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}

          {fieldError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{fieldError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={isSubmitting} size="lg">
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Estimating via Azure API…
                </>
              ) : (
                "Estimate Topsoil Carbon"
              )}
            </Button>
            <Button type="button" variant="outline" onClick={handleReset} disabled={isSubmitting}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset to SL-0001
            </Button>
          </div>
        </form>

        <div className="lg:col-span-5 space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Live Estimation Result</h2>
              <Badge variant={result ? "forest" : "neutral"}>
                {result ? "Live API Response" : "Awaiting Request"}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              {isSubmitting && (
                <div className="py-8 text-center space-y-2 text-sm text-[#556258]">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#345e43]" />
                  <p>Calling Azure Container Apps `/explain` endpoint…</p>
                  <p className="text-xs">Cold starts from zero replicas may take up to 15s.</p>
                </div>
              )}

              {!isSubmitting && apiError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 space-y-3"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold">Live API Request Failed</p>
                      <p className="mt-1">{apiError}</p>
                    </div>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={() => submitEstimation()}>
                    Retry Request
                  </Button>
                </div>
              )}

              {!isSubmitting && !apiError && !result && (
                <p className="py-6 text-sm text-[#556258]">
                  Submit the nine environmental covariates to retrieve a live EBM estimate and
                  exact additive term breakdown from Azure Container Apps.
                </p>
              )}

              {!isSubmitting && result && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-[#345e43]/8 border border-[#345e43]/20 p-4">
                    <p className="text-xs uppercase tracking-wider text-[#294b35]">
                      Estimated Topsoil Total Carbon (0–15 cm)
                    </p>
                    <p className="font-mono text-3xl font-semibold text-[#1f2922] mt-1">
                      {result.prediction.toFixed(6)}%
                    </p>
                    <p className="text-xs text-[#556258] mt-1">
                      {result.units} · {result.model_name} v{result.model_version}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-lg border border-[#efeee7] bg-[#faf9f5] p-3">
                      <p className="text-xs text-[#556258]">Base Intercept</p>
                      <p className="font-mono font-semibold mt-0.5">
                        {result.intercept.toFixed(4)}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#efeee7] bg-[#faf9f5] p-3">
                      <p className="text-xs text-[#556258]">Net Additive Shift</p>
                      <p className="font-mono font-semibold mt-0.5">
                        {result.prediction - result.intercept >= 0 ? "+" : ""}
                        {(result.prediction - result.intercept).toFixed(4)} pp
                      </p>
                    </div>
                  </div>

                  {result.warnings.length > 0 ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1">
                      <p className="font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Out-of-distribution / Range Warnings
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {result.warnings.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-[#345e43]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>All inputs within calibration bounds · Exact reconstruction verified</span>
                    </div>
                  )}

                  <div className="border-t border-[#efeee7] pt-3 text-xs font-mono text-[#556258] flex items-center justify-between">
                    <span>req: {result.request_id.slice(0, 12)}…</span>
                    {latencyMs !== null && <span>{latencyMs.toFixed(0)} ms</span>}
                  </div>

                  <Link to="/app/explain" className="block">
                    <Button variant="secondary" className="w-full">
                      Inspect Full Waterfall Explanation
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
