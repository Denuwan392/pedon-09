import researchData from "@/data/researchData.json";
import type { EnvironmentalInputs } from "@/lib/schemas";

export type FeatureKey = keyof EnvironmentalInputs;

export interface FeatureMeta {
  key: FeatureKey;
  label: string;
  unit: string;
  category: "Terrain" | "Climate" | "Vegetation";
  description: string;
  bounds: {
    min: number;
    max: number;
    median: number;
  };
  step: number;
}

const bounds = researchData.selection.input_bounds as Record<
  FeatureKey,
  { min: number; max: number; median: number }
>;

export const FEATURE_METADATA: FeatureMeta[] = [
  {
    key: "DEM_N",
    label: "Elevation",
    unit: "m",
    category: "Terrain",
    description: "Digital elevation model height above sea level.",
    bounds: bounds.DEM_N,
    step: 1,
  },
  {
    key: "Slope_d_N",
    label: "Slope angle",
    unit: "degrees",
    category: "Terrain",
    description: "Terrain surface inclination (0–90°).",
    bounds: bounds.Slope_d_N,
    step: 0.05,
  },
  {
    key: "SAGA_WI_N",
    label: "SAGA wetness index",
    unit: "dimensionless",
    category: "Terrain",
    description: "Topographic potential for soil moisture accumulation.",
    bounds: bounds.SAGA_WI_N,
    step: 0.1,
  },
  {
    key: "Rainfal_N",
    label: "Mean annual rainfall",
    unit: "mm/year",
    category: "Climate",
    description: "Long-term mean annual precipitation.",
    bounds: bounds.Rainfal_N,
    step: 10,
  },
  {
    key: "Temp_N",
    label: "Annual mean temperature",
    unit: "°C",
    category: "Climate",
    description: "Mean annual surface air temperature (must lie between min and max).",
    bounds: bounds.Temp_N,
    step: 0.1,
  },
  {
    key: "Temp_Min_N",
    label: "Annual minimum temperature",
    unit: "°C",
    category: "Climate",
    description: "Annual minimum temperature covariate.",
    bounds: bounds.Temp_Min_N,
    step: 0.1,
  },
  {
    key: "Temp_Max_N",
    label: "Annual maximum temperature",
    unit: "°C",
    category: "Climate",
    description: "Annual maximum temperature covariate.",
    bounds: bounds.Temp_Max_N,
    step: 0.1,
  },
  {
    key: "VPD_N",
    label: "Vapour pressure deficit",
    unit: "kPa",
    category: "Climate",
    description: "Original source label ('vapour pressure deficient', WorldClim-derived).",
    bounds: bounds.VPD_N,
    step: 0.01,
  },
  {
    key: "Modis_N",
    label: "MODIS enhanced vegetation index",
    unit: "dimensionless",
    category: "Vegetation",
    description: "Annual mean EVI (2005–2014, valid range -1 to 1).",
    bounds: bounds.Modis_N,
    step: 0.01,
  },
];

export const FEATURE_MAP: Record<string, FeatureMeta> = Object.fromEntries(
  FEATURE_METADATA.map((item) => [item.key, item]),
);

export function formatTermLabel(term: string): string {
  if (term.includes(" & ")) {
    return term
      .split(" & ")
      .map((part) => FEATURE_MAP[part]?.label ?? part)
      .join(" × ");
  }
  return FEATURE_MAP[term]?.label ?? term;
}
