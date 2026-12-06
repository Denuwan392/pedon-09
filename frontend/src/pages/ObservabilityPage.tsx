import { useQuery } from "@tanstack/react-query";
import { RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import researchData from "@/data/researchData.json";
import { pedonApi } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export function ObservabilityPage() {
  const healthQuery = useQuery({
    queryKey: ["obs-health"],
    queryFn: () => pedonApi.health(),
    retry: 1,
  });
  const readyQuery = useQuery({
    queryKey: ["obs-ready"],
    queryFn: () => pedonApi.ready(),
    retry: 1,
  });
  const infoQuery = useQuery({
    queryKey: ["obs-info"],
    queryFn: () => pedonApi.modelInfo(),
    retry: 1,
  });

  const refreshAll = () => {
    void healthQuery.refetch();
    void readyQuery.refetch();
    void infoQuery.refetch();
  };

  const expectedSha = researchData.release.model_artifact_sha256;
  const liveSha = infoQuery.data?.data.model_artifact_sha256;
  const shaMatches = Boolean(liveSha && liveSha === expectedSha);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#556258]">
            Azure Container Apps · Live Runtime Telemetry
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1f2922] mt-1">
            Infrastructure &amp; Model Observability
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={refreshAll}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Probe Live Endpoints
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5 space-y-1">
            <p className="text-xs uppercase text-[#556258]">/health Liveness</p>
            {healthQuery.isError ? (
              <Badge variant="danger">Unreachable</Badge>
            ) : (
              <p className="font-mono text-lg font-semibold text-[#345e43]">
                {healthQuery.data?.data.status ?? "checking…"} (
                {healthQuery.data?.latencyMs.toFixed(0) ?? "—"} ms)
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 space-y-1">
            <p className="text-xs uppercase text-[#556258]">/ready Artifact Check</p>
            {readyQuery.isError ? (
              <Badge variant="danger">Not Ready</Badge>
            ) : (
              <p className="font-mono text-lg font-semibold text-[#345e43]">
                {readyQuery.data?.data.status ?? "checking…"} (
                {readyQuery.data?.latencyMs.toFixed(0) ?? "—"} ms)
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 space-y-1">
            <p className="text-xs uppercase text-[#556258]">Artifact SHA-256 Match</p>
            {infoQuery.isLoading ? (
              <span className="text-xs text-[#556258]">Verifying…</span>
            ) : shaMatches ? (
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#345e43]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Verified against release.json</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-sm font-semibold text-red-700">
                <AlertTriangle className="h-4 w-4" />
                <span>Mismatch or unavailable</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Live `/model/info` Metadata</h2>
          <Badge variant="forest">Live Response</Badge>
        </CardHeader>
        <CardContent>
          {infoQuery.data ? (
            <dl className="grid gap-3 sm:grid-cols-2 text-xs font-mono">
              <div className="rounded-lg border border-[#efeee7] bg-[#faf9f5] p-3">
                <dt className="text-[#556258]">Cloud Platform / Service</dt>
                <dd className="mt-1 font-semibold">
                  {infoQuery.data.data.cloud_platform ?? "unknown"} ·{" "}
                  {infoQuery.data.data.cloud_service ?? "unknown"}
                </dd>
              </div>
              <div className="rounded-lg border border-[#efeee7] bg-[#faf9f5] p-3">
                <dt className="text-[#556258]">Deployment Revision</dt>
                <dd className="mt-1 font-semibold">
                  {infoQuery.data.data.deployment_revision ?? "unknown"}
                </dd>
              </div>
              <div className="rounded-lg border border-[#efeee7] bg-[#faf9f5] p-3 sm:col-span-2">
                <dt className="text-[#556258]">Model Artifact SHA-256</dt>
                <dd className="mt-1 break-all">{infoQuery.data.data.model_artifact_sha256}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-[#556258]">Waiting for live `/model/info` response…</p>
          )}
          <p className="mt-4 text-xs text-[#556258]">
            <strong>Monitoring boundary:</strong> Azure Monitor &amp; Log Analytics track
            infrastructure latency, HTTP status, and out-of-distribution (`ood_warning`) rates.
            Production predictive accuracy cannot be measured without new laboratory dry-combustion
            soil carbon measurements.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
