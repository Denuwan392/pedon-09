import { useState } from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  BookOpen,
  Compass,
  Database,
  FlaskConical,
  GitBranch,
  Layers,
  Menu,
  Sliders,
  X,
} from "lucide-react";
import { pedonApi } from "@/lib/api";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/app", label: "Overview", icon: Compass, end: true },
  { to: "/app/estimate", label: "Carbon Estimator", icon: Sliders, end: false },
  { to: "/app/explain", label: "Explainability", icon: GitBranch, end: false },
  { to: "/app/performance", label: "Model Performance", icon: BarChart3, end: false },
  { to: "/app/dataset", label: "Dataset Explorer", icon: Database, end: false },
  { to: "/app/methodology", label: "Methodology", icon: FlaskConical, end: false },
  { to: "/app/observability", label: "Observability", icon: Activity, end: false },
  { to: "/app/about", label: "About & References", icon: BookOpen, end: false },
];

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const readyQuery = useQuery({
    queryKey: ["api-ready"],
    queryFn: () => pedonApi.ready(),
    staleTime: 60_000,
    retry: false,
  });

  const apiBadge = readyQuery.isLoading ? (
    <Badge variant="neutral">
      <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
      Waking Azure API…
    </Badge>
  ) : readyQuery.isError ? (
    <Badge variant="danger">
      <span className="h-2 w-2 rounded-full bg-red-600" />
      API Unavailable
    </Badge>
  ) : (
    <Badge variant="forest">
      <span className="h-2 w-2 rounded-full bg-[#345e43]" />
      Azure API Ready · {readyQuery.data?.data.model_name}
    </Badge>
  );

  const navContent = (
    <nav aria-label="Research workspace" className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#345e43]",
              isActive
                ? "bg-[#345e43] text-white"
                : "text-[#455048] hover:bg-[#efeee7] hover:text-[#1f2922]",
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#1f2922] flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#e5e3da] bg-[#faf9f5]/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#dcd9ce] bg-white text-[#1f2922] lg:hidden"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <Link to="/" className="flex items-center gap-2.5 focus-visible:outline-none">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#345e43] text-white">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <span className="font-display text-lg font-semibold tracking-tight text-[#1f2922]">
                  PEDON-09
                </span>
                <span className="hidden sm:inline-block ml-2 text-xs font-mono text-[#556258]">
                  Sri Lankan Paddy Topsoil Carbon (0–15 cm)
                </span>
              </div>
            </Link>
          </div>
          <div className="flex items-center gap-3">{apiBadge}</div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6">
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-24 space-y-6">
            {navContent}
            <div className="rounded-xl border border-[#e5e3da] bg-[#f2f0e8]/70 p-4 text-xs text-[#455048] space-y-2">
              <p className="font-semibold text-[#1f2922]">Research Boundary</p>
              <p>
                Estimates topsoil total carbon concentration (%) from 9 environmental covariates.
                Does not replace laboratory dry-combustion analysis or measure carbon stocks.
              </p>
            </div>
          </div>
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/30"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-50 w-72 bg-[#faf9f5] p-5 border-r border-[#e5e3da] shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <span className="font-display text-lg font-semibold">Workspace</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md p-1 text-[#556258]"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {navContent}
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
