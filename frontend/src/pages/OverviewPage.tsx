import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight, CheckCircle2, AlertTriangle } from "lucide-react";
import researchData from "@/data/researchData.json";
import { pedonApi } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export function OverviewPage() {
  const infoQuery = useQuery({
    queryKey: ["model-info"],
    queryFn: () => pedonApi.modelInfo(),
    staleTime: 60_000,
    retry: 1,
  });

  const comparison = researchData.model_comparison.map((row) => ({
    model: row.model,
    cvRmse: Number(row.cv_rmse_mean.toFixed(4)),
    evalRmse: Number(row.rmse.toFixed(4)),
  }));

  const selected = researchData.release.recorded_evaluation_metrics;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#556258]">
            Archived Research + Live Cloud Serving
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1f2922] mt-1">
            PEDON-09 Research Overview
          </h1>
        </div>
        <Link to="/app/estimate">
          <Button>
            Open Carbon Estimator
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wider text-[#556258]">Selected EBM</p>
            <p className="font-mono text-xl font-semibold mt-1">
              {researchData.release.model_name}
            </p>
            <p className="text-xs text-[#556258] mt-1">
              v{researchData.release.model_version} · Identity link
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wider text-[#556258]">
              Independent Eval RMSE (n=99)
            </p>
            <p className="font-mono text-2xl font-semibold mt-1 text-[#345e43]">
              {selected.rmse.toFixed(4)} pp
            </p>
            <p className="text-xs text-[#556258] mt-1">
              MAE {selected.mae.toFixed(4)} · R² {selected.r2.toFixed(4)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wider text-[#556258]">
              Dataset Split (Original)
            </p>
            <p className="font-mono text-2xl font-semibold mt-1">888 / 99</p>
            <p className="text-xs text-[#556258] mt-1">
              108 coordinate blocks in calibration CV
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wider text-[#556258]">Live Azure Backend</p>
            {infoQuery.isLoading ? (
              <p className="text-sm text-[#556258] mt-2">Checking Azure Container Apps…</p>
            ) : infoQuery.isError ? (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-red-700">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Endpoint unreachable</span>
              </div>
            ) : (
              <div className="mt-1">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-[#345e43]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Verified ({infoQuery.data?.latencyMs.toFixed(0)} ms)</span>
                </div>
                <p className="font-mono text-xs text-[#556258] mt-1 truncate">
                  {infoQuery.data?.data.deployment_revision ?? "azure-container-apps"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Calibration CV vs. Independent Evaluation RMSE
            </h2>
            <p className="text-xs text-[#556258]">
              Archived comparison across all six finalized models (lower RMSE in percentage points
              is better).
            </p>
          </div>
          <Badge variant="neutral">Archived Results</Badge>
        </CardHeader>
        <CardContent>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparison} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8e6dd" vertical={false} />
                <XAxis dataKey="model" tick={{ fontSize: 11, fill: "#455048" }} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#455048" }}
                  label={{
                    value: "RMSE (pp)",
                    angle: -90,
                    position: "insideLeft",
                    style: { fontSize: 11, fill: "#556258" },
                  }}
                />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="cvRmse"
                  name="5-Fold Coordinate-Block CV RMSE"
                  fill="#345e43"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="evalRmse"
                  name="Independent Evaluation RMSE (n=99)"
                  fill="#a76b46"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
