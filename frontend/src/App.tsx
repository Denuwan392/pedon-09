import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PredictionProvider } from "@/context/PredictionContext";
import { AppShell } from "@/components/AppShell";
import { LandingPage } from "@/pages/LandingPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { EstimatorPage } from "@/pages/EstimatorPage";
import { ExplainabilityPage } from "@/pages/ExplainabilityPage";
import { PerformancePage } from "@/pages/PerformancePage";
import { DatasetExplorerPage } from "@/pages/DatasetExplorerPage";
import { MethodologyPage } from "@/pages/MethodologyPage";
import { ObservabilityPage } from "@/pages/ObservabilityPage";
import { AboutPage } from "@/pages/AboutPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PredictionProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/app" element={<AppShell />}>
              <Route index element={<OverviewPage />} />
              <Route path="estimate" element={<EstimatorPage />} />
              <Route path="explain" element={<ExplainabilityPage />} />
              <Route path="performance" element={<PerformancePage />} />
              <Route path="dataset" element={<DatasetExplorerPage />} />
              <Route path="methodology" element={<MethodologyPage />} />
              <Route path="observability" element={<ObservabilityPage />} />
              <Route path="about" element={<AboutPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </PredictionProvider>
    </QueryClientProvider>
  );
}

export default App;
