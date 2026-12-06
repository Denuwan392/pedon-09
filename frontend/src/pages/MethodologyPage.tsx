import researchData from "@/data/researchData.json";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";

export function MethodologyPage() {
  const params = researchData.ebm_parameters;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-wider text-[#556258]">
          Scientific Design &amp; Leakage Guards
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#1f2922] mt-1">
          Research Methodology
        </h1>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-display text-lg font-semibold">
            Explainable Boosting Machine (Identity Link)
          </h2>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[#455048] leading-relaxed">
          <p className="font-mono text-sm bg-[#faf9f5] border border-[#efeee7] rounded-lg p-3 text-[#1f2922]">
            ŷ(x) = β₀ + Σ fⱼ(xⱼ) + Σ fⱼₖ(xⱼ, xₖ)
          </p>
          <p>
            Unlike classification EBMs that operate on a logit scale, PEDON-09 uses{" "}
            <code className="font-mono text-xs">ExplainableBoostingRegressor</code> with an{" "}
            <strong>identity link</strong>. The base intercept (
            <code className="font-mono text-xs">2.4132%</code>) and every learned main or pairwise
            interaction term add directly in <strong>percentage points (pp)</strong> of topsoil
            total carbon concentration.
          </p>
          <div className="grid gap-3 sm:grid-cols-3 pt-2 text-xs font-mono">
            <div className="rounded-lg border border-[#efeee7] bg-[#faf9f5] p-3">
              interactions: {params.interactions} · max_interaction_bins: {params.max_interaction_bins}
            </div>
            <div className="rounded-lg border border-[#efeee7] bg-[#faf9f5] p-3">
              learning_rate: {params.learning_rate} · max_bins: {params.max_bins}
            </div>
            <div className="rounded-lg border border-[#efeee7] bg-[#faf9f5] p-3">
              max_leaves: {params.max_leaves} · min_samples_leaf: {params.min_samples_leaf}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="font-display text-lg font-semibold">
              Partition Preservation &amp; Coordinate-Block CV
            </h2>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-[#455048]">
            <p>
              The original researchers (Paranavithana et al.) supplied the 888/99 partition (`Cal`
              + `Addi` = 888 calibration; `Val` + `val` = 99 independent evaluation).
            </p>
            <p>
              Five-fold GroupKFold coordinate-block CV (108 blocks, width 25,000 in unverified
              source coordinate units) was applied strictly <strong>within</strong> the 888
              calibration rows, with fold-local median imputation and scaling.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="font-display text-lg font-semibold">Scientific Limitations</h2>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-[#455048]">
            <ul className="list-disc pl-4 space-y-1.5">
              <li>
                The <code className="font-mono text-xs">_N</code> suffix comes from the original
                source table and does not establish min-max normalization.
              </li>
              <li>
                High multicollinearity among temperature covariates (VIF up to 13,211) means
                importance is shared across correlated terms; associations are not causal.
              </li>
              <li>
                99 evaluation sites, unverified coordinate CRS, and no laboratory carbon-stock
                bulk density measurements.
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
