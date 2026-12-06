import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import researchData from "@/data/researchData.json";
import { PredictionProvider } from "@/context/PredictionContext";
import { EstimatorPage } from "@/pages/EstimatorPage";

function renderEstimator() {
  return render(
    <MemoryRouter>
      <PredictionProvider>
        <EstimatorPage />
      </PredictionProvider>
    </MemoryRouter>,
  );
}

describe("EstimatorPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows validation error on empty field and renders live SL-0001 prediction on success", async () => {
    const validResponse = {
      request_id: "req-test-123",
      model_name: "ebm_interactions_3",
      model_version: "1.0.0",
      prediction: researchData.local_example_sl0001.prediction,
      intercept: researchData.local_example_sl0001.intercept,
      reconstructed: researchData.local_example_sl0001.reconstructed,
      units: "% dry soil mass",
      contributions: researchData.local_example_sl0001.contributions,
      warnings: [],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify(validResponse), { status: 200 })),
    );

    renderEstimator();

    const demInput = screen.getByLabelText(/Elevation/i);
    fireEvent.change(demInput, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /Estimate Topsoil Carbon/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Elevation.*required/i);

    fireEvent.click(screen.getByRole("button", { name: /Reset to SL-0001/i }));
    fireEvent.click(screen.getByRole("button", { name: /Estimate Topsoil Carbon/i }));

    await waitFor(() => {
      expect(screen.getByText("3.187648%")).toBeInTheDocument();
    });

    // Changing an input clears stale prediction state.
    fireEvent.change(demInput, { target: { value: "10" } });
    expect(screen.queryByText("3.187648%")).not.toBeInTheDocument();
  });

  it("surfaces API failure with retry button instead of falling back to mock values", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: "Backend down" }), { status: 500 })),
    );

    renderEstimator();
    fireEvent.click(screen.getByRole("button", { name: /Estimate Topsoil Carbon/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/Live API Request Failed/i);
    expect(screen.getByRole("button", { name: /Retry Request/i })).toBeInTheDocument();
  });
});
