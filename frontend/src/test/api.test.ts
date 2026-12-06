import { afterEach, describe, expect, it, vi } from "vitest";
import researchData from "@/data/researchData.json";
import { pedonApi, PedonApiError } from "@/lib/api";
import type { EnvironmentalInputs } from "@/lib/schemas";

describe("pedonApi client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("retries 503 cold-start responses and validates SL-0001 explain response", async () => {
    const validResponse = {
      request_id: "req-sl0001",
      model_name: "ebm_interactions_3",
      model_version: "1.0.0",
      prediction: researchData.local_example_sl0001.prediction,
      intercept: researchData.local_example_sl0001.intercept,
      reconstructed: researchData.local_example_sl0001.reconstructed,
      units: "% dry soil mass",
      contributions: researchData.local_example_sl0001.contributions,
      warnings: [],
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "cold start" }), { status: 503 }),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(validResponse), { status: 200 }));

    vi.stubGlobal("fetch", fetchMock);

    const res = await pedonApi.explain(researchData.sl0001_inputs as EnvironmentalInputs);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res.data.prediction).toBeCloseTo(3.1876475663832786, 6);
  });

  it("throws PedonApiError on HTTP 422 without retrying or fabricating predictions", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Minimum temperature must not exceed mean" }), {
        status: 422,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      pedonApi.explain(researchData.sl0001_inputs as EnvironmentalInputs),
    ).rejects.toBeInstanceOf(PedonApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
