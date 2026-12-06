import { Card, CardContent, CardHeader } from "@/components/ui/Card";

export function AboutPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-wider text-[#556258]">
          CM3720 · University of Moratuwa
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#1f2922] mt-1">
          About &amp; Scientific References
        </h1>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-display text-lg font-semibold">Dataset &amp; Research Attribution</h2>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[#455048] leading-relaxed">
          <p>
            <strong>Source Dataset (CC BY 4.0):</strong> Paranavithana, T., Karunaratne, S.,
            Wimalathunge, N., Malone, B., Macdonald, B., Bishop, T., &amp; Ratnayake, R. (2023).{" "}
            <em>
              Raw dataset and R scripts for: Unravelling spatial drivers of topsoil total carbon
              variability in tropical paddy soils of Sri Lanka
            </em>
            . Mendeley Data, V3.{" "}
            <a
              href="https://doi.org/10.17632/dnw2v82r8y.3"
              target="_blank"
              rel="noreferrer"
              className="text-[#345e43] underline"
            >
              doi:10.17632/dnw2v82r8y.3
            </a>
          </p>
          <p>
            <strong>Original Article:</strong> Paranavithana et al. (2024),{" "}
            <em>Geoderma Regional</em> 36, e00745.{" "}
            <a
              href="https://doi.org/10.1016/j.geodrs.2023.e00745"
              target="_blank"
              rel="noreferrer"
              className="text-[#345e43] underline"
            >
              doi:10.1016/j.geodrs.2023.e00745
            </a>
          </p>
          <p>
            <strong>Architecture:</strong> React + TypeScript + Vite frontend (Vercel) consuming the
            frozen <code className="font-mono text-xs">ebm_interactions_3</code> FastAPI service on
            Microsoft Azure Container Apps, with the original Streamlit prototype retained as a
            fallback.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
