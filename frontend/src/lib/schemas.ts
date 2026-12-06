import { z } from "zod";

export const EnvironmentalInputsSchema = z
  .object({
    DEM_N: z.number().finite("Elevation must be a finite number"),
    Slope_d_N: z
      .number()
      .finite("Slope angle must be a finite number")
      .min(0, "Slope angle cannot be negative")
      .max(90, "Slope angle cannot exceed 90 degrees"),
    SAGA_WI_N: z.number().finite("SAGA wetness index must be a finite number"),
    Rainfal_N: z
      .number()
      .finite("Mean annual rainfall must be a finite number")
      .min(0, "Mean annual rainfall cannot be negative"),
    Temp_N: z.number().finite("Annual mean temperature must be a finite number"),
    Temp_Min_N: z.number().finite("Annual minimum temperature must be a finite number"),
    Temp_Max_N: z.number().finite("Annual maximum temperature must be a finite number"),
    VPD_N: z
      .number()
      .finite("Vapour pressure deficit must be a finite number")
      .min(0, "Vapour pressure deficit cannot be negative"),
    Modis_N: z
      .number()
      .finite("MODIS EVI must be a finite number")
      .min(-1, "MODIS EVI must be between -1 and 1")
      .max(1, "MODIS EVI must be between -1 and 1"),
  })
  .refine((data) => data.Temp_Min_N <= data.Temp_N && data.Temp_N <= data.Temp_Max_N, {
    message: "Annual minimum temperature must not exceed mean or maximum temperature",
    path: ["Temp_N"],
  });

export type EnvironmentalInputs = z.infer<typeof EnvironmentalInputsSchema>;

export const HealthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const ReadyResponseSchema = z.object({
  status: z.literal("ready"),
  model_name: z.string(),
  model_version: z.string(),
  model_artifact_sha256: z.string(),
});
export type ReadyResponse = z.infer<typeof ReadyResponseSchema>;

export const PredictResponseSchema = z.object({
  request_id: z.string(),
  model_name: z.string(),
  model_version: z.string(),
  prediction: z.number().finite(),
  units: z.string().default("% dry soil mass"),
  warnings: z.array(z.string()),
});
export type PredictResponse = z.infer<typeof PredictResponseSchema>;

export const ContributionItemSchema = z.object({
  term: z.string(),
  contribution: z.number().finite(),
  kind: z.enum(["feature", "interaction"]),
});
export type ContributionItem = z.infer<typeof ContributionItemSchema>;

export const ExplainResponseSchema = z
  .object({
    request_id: z.string(),
    model_name: z.string(),
    model_version: z.string(),
    prediction: z.number().finite(),
    intercept: z.number().finite(),
    reconstructed: z.number().finite(),
    units: z.string().default("% dry soil mass"),
    contributions: z.array(ContributionItemSchema),
    warnings: z.array(z.string()),
  })
  .refine(
    (data) => {
      const sum = data.contributions.reduce((acc, item) => acc + item.contribution, 0);
      return (
        Math.abs(data.prediction - data.reconstructed) <= 1e-9 &&
        Math.abs(data.prediction - (data.intercept + sum)) <= 1e-9
      );
    },
    {
      message: "Explanation intercept and term contributions failed to reconstruct prediction",
    },
  );
export type ExplainResponse = z.infer<typeof ExplainResponseSchema>;

export const ModelInfoResponseSchema = z.object({
  model_name: z.string(),
  model_version: z.string(),
  input_schema_version: z.string().optional(),
  model_artifact_sha256: z.string(),
  training_dataset_sha256: z.string().optional(),
  evaluation_dataset_sha256: z.string().optional(),
  source_commit: z.string().optional(),
  source_tag: z.string().optional(),
  container_image_tag: z.string().optional(),
  container_image_digest: z.string().optional(),
  deployment_revision: z.string().optional(),
  cloud_service: z.string().optional(),
  cloud_platform: z.string().optional(),
  features: z.array(z.string()),
  input_bounds: z.record(
    z.object({
      min: z.number(),
      max: z.number(),
      median: z.number(),
    }),
  ),
});
export type ModelInfoResponse = z.infer<typeof ModelInfoResponseSchema>;

export const ModelMetricsResponseSchema = z.object({
  model_name: z.string(),
  model_version: z.string(),
  recorded_evaluation_metrics: z.object({
    dataset: z.string(),
    n_observations: z.number(),
    rmse: z.number(),
    mae: z.number(),
    r2: z.number(),
    median_ae: z.number(),
    mean_signed_error: z.number(),
  }),
  comparators: z.array(z.record(z.union([z.string(), z.number()]))),
});
export type ModelMetricsResponse = z.infer<typeof ModelMetricsResponseSchema>;

export const ModelImportanceResponseSchema = z.object({
  model_name: z.string(),
  model_version: z.string(),
  terms: z.array(
    z.object({
      term: z.string(),
      importance: z.number(),
      kind: z.enum(["feature", "interaction"]),
    }),
  ),
});
export type ModelImportanceResponse = z.infer<typeof ModelImportanceResponseSchema>;
