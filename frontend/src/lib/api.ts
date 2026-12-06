import { z } from "zod";
import {
  EnvironmentalInputsSchema,
  ExplainResponseSchema,
  HealthResponseSchema,
  ModelImportanceResponseSchema,
  ModelInfoResponseSchema,
  ModelMetricsResponseSchema,
  PredictResponseSchema,
  ReadyResponseSchema,
  type EnvironmentalInputs,
  type ExplainResponse,
  type HealthResponse,
  type ModelImportanceResponse,
  type ModelInfoResponse,
  type ModelMetricsResponse,
  type PredictResponse,
  type ReadyResponse,
} from "@/lib/schemas";

const DEFAULT_API_BASE = "/api";
const DEFAULT_TIMEOUT_MS = 25_000; // Allows Azure Container Apps cold start from min-replicas=0.
const RETRYABLE_STATUS = new Set([502, 503, 504]);

export class PedonApiError extends Error {
  readonly status?: number;
  readonly isTimeout: boolean;

  constructor(message: string, options?: { status?: number; isTimeout?: boolean }) {
    super(message);
    this.name = "PedonApiError";
    this.status = options?.status;
    this.isTimeout = options?.isTimeout ?? false;
  }
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  return (configured || DEFAULT_API_BASE).replace(/\/+$/, "");
}

async function fetchWithRetry<T>(
  path: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  init?: RequestInit,
  options?: { retries?: number; timeoutMs?: number },
): Promise<{ data: T; latencyMs: number }> {
  const base = getApiBaseUrl();
  const url = `${base}${path}`;
  const retries = options?.retries ?? 2;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    const started = performance.now();

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...init?.headers,
        },
      });
      const latencyMs = performance.now() - started;

      if (!response.ok) {
        let detail = `API returned HTTP ${response.status}`;
        try {
          const errJson = (await response.json()) as { detail?: unknown };
          if (typeof errJson.detail === "string" && errJson.detail.trim()) {
            detail = errJson.detail;
          } else if (Array.isArray(errJson.detail) && errJson.detail.length > 0) {
            const first = errJson.detail[0] as { msg?: string };
            if (first?.msg) detail = first.msg;
          }
        } catch {
          // Keep generic HTTP error message.
        }

        if (RETRYABLE_STATUS.has(response.status) && attempt < retries) {
          await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
          continue;
        }
        throw new PedonApiError(detail, { status: response.status });
      }

      const json: unknown = await response.json();
      const parsed = schema.safeParse(json);
      if (!parsed.success) {
        throw new PedonApiError(
          `Response validation failed: ${parsed.error.issues[0]?.message ?? "Invalid payload"}`,
        );
      }

      return { data: parsed.data, latencyMs };
    } catch (error) {
      if (error instanceof PedonApiError) {
        lastError = error;
        if (error.status && !RETRYABLE_STATUS.has(error.status)) {
          throw error;
        }
      } else if (error instanceof DOMException && error.name === "AbortError") {
        lastError = new PedonApiError(
          "Request timed out while waiting for the Azure Container Apps API (cold start may be in progress).",
          { isTimeout: true },
        );
      } else {
        lastError = new PedonApiError(
          error instanceof Error ? error.message : "Network error communicating with model API",
        );
      }

      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    } finally {
      window.clearTimeout(timer);
    }
  }

  throw lastError ?? new PedonApiError("Model API request failed");
}

export const pedonApi = {
  health: (): Promise<{ data: HealthResponse; latencyMs: number }> =>
    fetchWithRetry("/health", HealthResponseSchema, { method: "GET" }, { retries: 1 }),

  ready: (): Promise<{ data: ReadyResponse; latencyMs: number }> =>
    fetchWithRetry("/ready", ReadyResponseSchema, { method: "GET" }, { retries: 2 }),

  modelInfo: (): Promise<{ data: ModelInfoResponse; latencyMs: number }> =>
    fetchWithRetry("/model/info", ModelInfoResponseSchema, { method: "GET" }, { retries: 1 }),

  modelMetrics: (): Promise<{ data: ModelMetricsResponse; latencyMs: number }> =>
    fetchWithRetry("/model/metrics", ModelMetricsResponseSchema, { method: "GET" }, { retries: 1 }),

  modelImportance: (): Promise<{ data: ModelImportanceResponse; latencyMs: number }> =>
    fetchWithRetry("/model/importance", ModelImportanceResponseSchema, { method: "GET" }, { retries: 1 }),

  predict: (inputs: EnvironmentalInputs): Promise<{ data: PredictResponse; latencyMs: number }> => {
    const validated = EnvironmentalInputsSchema.parse(inputs);
    return fetchWithRetry("/predict", PredictResponseSchema, {
      method: "POST",
      body: JSON.stringify(validated),
    });
  },

  explain: (inputs: EnvironmentalInputs): Promise<{ data: ExplainResponse; latencyMs: number }> => {
    const validated = EnvironmentalInputsSchema.parse(inputs);
    return fetchWithRetry("/explain", ExplainResponseSchema, {
      method: "POST",
      body: JSON.stringify(validated),
    });
  },
};
