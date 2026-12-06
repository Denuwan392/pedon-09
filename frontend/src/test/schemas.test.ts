import { describe, expect, it } from "vitest";
import researchData from "@/data/researchData.json";
import { EnvironmentalInputsSchema, ExplainResponseSchema } from "@/lib/schemas";

describe("PEDON-09 Zod schemas", () => {
  it("validates SL-0001 environmental inputs and rejects domain violations", () => {
    expect(EnvironmentalInputsSchema.safeParse(researchData.sl0001_inputs).success).toBe(true);

    expect(
      EnvironmentalInputsSchema.safeParse({
        ...researchData.sl0001_inputs,
        Temp_Min_N: 35,
      }).success,
    ).toBe(false);

    expect(
      EnvironmentalInputsSchema.safeParse({
        ...researchData.sl0001_inputs,
        Rainfal_N: -10,
      }).success,
    ).toBe(false);

    expect(
      EnvironmentalInputsSchema.safeParse({
        ...researchData.sl0001_inputs,
        Modis_N: 1.5,
      }).success,
    ).toBe(false);
  });

  it("validates exact additive reconstruction on SL-0001 and rejects mismatched sums", () => {
    const validPayload = {
      request_id: "req-1",
      model_name: "ebm_interactions_3",
      model_version: "1.0.0",
      prediction: researchData.local_example_sl0001.prediction,
      intercept: researchData.local_example_sl0001.intercept,
      reconstructed: researchData.local_example_sl0001.reconstructed,
      units: "% dry soil mass",
      contributions: researchData.local_example_sl0001.contributions,
      warnings: [],
    };
    expect(ExplainResponseSchema.safeParse(validPayload).success).toBe(true);

    const brokenPayload = {
      ...validPayload,
      prediction: 9.99,
    };
    expect(ExplainResponseSchema.safeParse(brokenPayload).success).toBe(false);
  });
});
