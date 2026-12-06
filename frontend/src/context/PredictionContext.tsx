import { createContext, useContext, useState, type ReactNode } from "react";
import type { EnvironmentalInputs, ExplainResponse } from "@/lib/schemas";

interface PredictionState {
  inputs: EnvironmentalInputs | null;
  sampleLabel: string | null;
  result: ExplainResponse | null;
  latencyMs: number | null;
  setPrediction: (payload: {
    inputs: EnvironmentalInputs;
    sampleLabel: string | null;
    result: ExplainResponse;
    latencyMs: number;
  }) => void;
  clearPrediction: () => void;
}

const PredictionContext = createContext<PredictionState | null>(null);

export function PredictionProvider({ children }: { children: ReactNode }) {
  const [inputs, setInputs] = useState<EnvironmentalInputs | null>(null);
  const [sampleLabel, setSampleLabel] = useState<string | null>(null);
  const [result, setResult] = useState<ExplainResponse | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);

  const setPrediction: PredictionState["setPrediction"] = (payload) => {
    setInputs(payload.inputs);
    setSampleLabel(payload.sampleLabel);
    setResult(payload.result);
    setLatencyMs(payload.latencyMs);
  };

  const clearPrediction = () => {
    setInputs(null);
    setSampleLabel(null);
    setResult(null);
    setLatencyMs(null);
  };

  return (
    <PredictionContext.Provider
      value={{ inputs, sampleLabel, result, latencyMs, setPrediction, clearPrediction }}
    >
      {children}
    </PredictionContext.Provider>
  );
}

export function usePredictionState(): PredictionState {
  const ctx = useContext(PredictionContext);
  if (!ctx) {
    throw new Error("usePredictionState must be used within PredictionProvider");
  }
  return ctx;
}
