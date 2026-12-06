import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Loader2, Search } from "lucide-react";
import researchData from "@/data/researchData.json";
import { fetchSplitCsv } from "@/lib/csv";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

const PAGE_SIZE = 20;

export function DatasetExplorerPage() {
  const [split, setSplit] = useState<"calibration" | "evaluation">("calibration");
  const [zoneFilter, setZoneFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  const csvQuery = useQuery({
    queryKey: ["dataset-csv", split],
    queryFn: () => fetchSplitCsv(split),
    staleTime: Infinity,
  });

  const filtered = useMemo(() => {
    const rows = csvQuery.data ?? [];
    const q = searchTerm.trim().toLowerCase();
    return rows.filter((row) => {
      if (zoneFilter !== "ALL" && row.Zone !== zoneFilter) return false;
      if (q && !row.sample_id.toLowerCase().includes(q) && !row.Sample_status.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [csvQuery.data, zoneFilter, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#556258]">
            Verified Mendeley Data V3 · CC BY 4.0
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1f2922] mt-1">
            Dataset Explorer
          </h1>
        </div>
        <a href={`/data/${split}.csv`} download={`pedon09_${split}.csv`}>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4" aria-hidden="true" />
            Download {split}.csv
          </Button>
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase text-[#556258]">Calibration Skewness (TC1)</p>
            <p className="font-mono text-2xl font-semibold mt-1">
              {researchData.eda_summary.target_skew.toFixed(2)}
            </p>
            <p className="text-xs text-[#556258] mt-1">
              Range {researchData.eda_summary.target_min}% – {researchData.eda_summary.target_max}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase text-[#556258]">Missing Cells</p>
            <p className="font-mono text-2xl font-semibold mt-1">0</p>
            <p className="text-xs text-[#556258] mt-1">Across all 987 source observations</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase text-[#556258]">Peak Temperature VIF</p>
            <p className="font-mono text-2xl font-semibold mt-1">13,211</p>
            <p className="text-xs text-[#556258] mt-1">Strong collinearity across Temp_N/Min/Max</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSplit("calibration");
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                split === "calibration"
                  ? "bg-[#345e43] text-white"
                  : "bg-[#efeee7] text-[#455048]"
              }`}
            >
              Calibration (888)
            </button>
            <button
              type="button"
              onClick={() => {
                setSplit("evaluation");
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                split === "evaluation"
                  ? "bg-[#345e43] text-white"
                  : "bg-[#efeee7] text-[#455048]"
              }`}
            >
              Evaluation (99)
            </button>
            <select
              aria-label="Filter by agro-ecological zone"
              value={zoneFilter}
              onChange={(e) => {
                setZoneFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#dcd9ce] bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Zones</option>
              <option value="D">Dry (D)</option>
              <option value="I">Intermediate (I)</option>
              <option value="W">Wet (W)</option>
            </select>
          </div>
          <div className="relative">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-[#556258]" />
            <input
              type="search"
              placeholder="Search sample_id or status…"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-[#dcd9ce] bg-white pl-8 pr-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345e43]"
            />
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {csvQuery.isLoading ? (
            <div className="py-10 text-center text-sm text-[#556258] flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading {split}.csv…
            </div>
          ) : (
            <>
              <table className="w-full text-left text-xs border-collapse font-mono">
                <thead>
                  <tr className="border-b border-[#dcd9ce] text-[#556258] uppercase">
                    <th scope="col" className="py-2 pr-3">sample_id</th>
                    <th scope="col" className="py-2 px-2">Zone</th>
                    <th scope="col" className="py-2 px-2">Status</th>
                    <th scope="col" className="py-2 px-2">TC1 (%)</th>
                    <th scope="col" className="py-2 px-2">DEM_N</th>
                    <th scope="col" className="py-2 px-2">Rainfal_N</th>
                    <th scope="col" className="py-2 px-2">Temp_N</th>
                    <th scope="col" className="py-2 pl-2">Modis_N</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efeee7]">
                  {pageRows.map((row) => (
                    <tr key={row.sample_id}>
                      <td className="py-2 pr-3 font-semibold">{row.sample_id}</td>
                      <td className="py-2 px-2">
                        <Badge variant="neutral">{row.Zone}</Badge>
                      </td>
                      <td className="py-2 px-2">{row.Sample_status}</td>
                      <td className="py-2 px-2 text-[#345e43] font-semibold">
                        {row.TC1.toFixed(2)}
                      </td>
                      <td className="py-2 px-2">{row.DEM_N.toFixed(0)}</td>
                      <td className="py-2 px-2">{row.Rainfal_N.toFixed(1)}</td>
                      <td className="py-2 px-2">{row.Temp_N.toFixed(2)}</td>
                      <td className="py-2 pl-2">{row.Modis_N.toFixed(3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 flex items-center justify-between text-xs text-[#556258]">
                <span>
                  Showing {pageRows.length} of {filtered.length} matching rows
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <span className="font-mono">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
