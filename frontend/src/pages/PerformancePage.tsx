import researchData from "@/data/researchData.json";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export function PerformancePage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-wider text-[#556258]">
          Archived Evaluation Artifacts
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#1f2922] mt-1">
          Model Performance &amp; Validation
        </h1>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Locked Independent Evaluation (n = 99)
            </h2>
            <p className="text-xs text-[#556258]">
              Original `Val`/`val` partition held out until calibration selection was frozen. 95%
              CIs use 1,000 source-coordinate block bootstrap replicates (54 blocks).
            </p>
          </div>
          <Badge variant="neutral">Archived Results</Badge>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#dcd9ce] text-xs uppercase tracking-wider text-[#556258]">
                <th scope="col" className="py-2.5 pr-4">Model</th>
                <th scope="col" className="py-2.5 px-3">MAE (pp)</th>
                <th scope="col" className="py-2.5 px-3">RMSE (pp)</th>
                <th scope="col" className="py-2.5 px-3">95% RMSE CI</th>
                <th scope="col" className="py-2.5 px-3">R²</th>
                <th scope="col" className="py-2.5 px-3">Median AE</th>
                <th scope="col" className="py-2.5 pl-3">Latency (ms)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeee7] font-mono text-xs">
              {researchData.independent_metrics.map((row) => (
                <tr
                  key={row.model}
                  className={
                    row.model === researchData.selection.selected_ebm
                      ? "bg-[#345e43]/6 font-semibold"
                      : ""
                  }
                >
                  <td className="py-2.5 pr-4 font-sans text-sm">
                    {row.model}
                    {row.model === researchData.selection.selected_ebm && (
                      <Badge variant="forest" className="ml-2">
                        Selected
                      </Badge>
                    )}
                  </td>
                  <td className="py-2.5 px-3">{row.mae.toFixed(4)}</td>
                  <td className="py-2.5 px-3">{row.rmse.toFixed(4)}</td>
                  <td className="py-2.5 px-3">
                    [{row.rmse_ci_low.toFixed(3)}, {row.rmse_ci_high.toFixed(3)}]
                  </td>
                  <td className="py-2.5 px-3">{row.r2.toFixed(4)}</td>
                  <td className="py-2.5 px-3">{row.median_ae.toFixed(4)}</td>
                  <td className="py-2.5 pl-3">{row.inference_ms_median.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Calibration 5-Fold Coordinate-Block CV (n = 888, 108 blocks)
            </h2>
            <p className="text-xs text-[#556258]">
              Used for model selection (`ebm_interactions_3` achieved lowest mean CV RMSE).
            </p>
          </div>
          <Badge variant="neutral">Calibration Only</Badge>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#dcd9ce] text-xs uppercase tracking-wider text-[#556258]">
                <th scope="col" className="py-2.5 pr-4">Candidate</th>
                <th scope="col" className="py-2.5 px-3">CV RMSE Mean ± SD</th>
                <th scope="col" className="py-2.5 px-3">CV MAE Mean</th>
                <th scope="col" className="py-2.5 px-3">CV R² Mean</th>
                <th scope="col" className="py-2.5 pl-3">OOF RMSE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efeee7] font-mono text-xs">
              {researchData.cv_results.map((row) => (
                <tr key={row.model}>
                  <td className="py-2.5 pr-4 font-sans text-sm">{row.model}</td>
                  <td className="py-2.5 px-3">
                    {row.cv_rmse_mean.toFixed(4)} ± {row.cv_rmse_std.toFixed(4)}
                  </td>
                  <td className="py-2.5 px-3">{row.cv_mae_mean.toFixed(4)}</td>
                  <td className="py-2.5 px-3">{row.cv_r2_mean.toFixed(4)}</td>
                  <td className="py-2.5 pl-3">{row.oof_rmse.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
