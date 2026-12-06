export interface SoilObservation {
  sample_id: string;
  Zone: string;
  X: number;
  Y: number;
  Sample_status: string;
  TC1: number;
  DEM_N: number;
  Slope_d_N: number;
  SAGA_WI_N: number;
  Rainfal_N: number;
  Temp_N: number;
  Temp_Min_N: number;
  Temp_Max_N: number;
  VPD_N: number;
  Modis_N: number;
  pH: number;
  source_excel_row: number;
  split: string;
}

const NUMERIC_FIELDS = new Set([
  "X",
  "Y",
  "TC1",
  "DEM_N",
  "Slope_d_N",
  "SAGA_WI_N",
  "Rainfal_N",
  "Temp_N",
  "Temp_Min_N",
  "Temp_Max_N",
  "VPD_N",
  "Modis_N",
  "pH",
  "source_excel_row",
]);

export function parseCsv(text: string): SoilObservation[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim());
  const rows: SoilObservation[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const values = line.split(",");
    const record: Record<string, string | number> = {};
    for (let j = 0; j < headers.length; j++) {
      const key = headers[j];
      const raw = (values[j] ?? "").trim();
      record[key] = NUMERIC_FIELDS.has(key) ? Number(raw) : raw;
    }
    rows.push(record as unknown as SoilObservation);
  }
  return rows;
}

export async function fetchSplitCsv(split: "calibration" | "evaluation"): Promise<SoilObservation[]> {
  const response = await fetch(`/data/${split}.csv`);
  if (!response.ok) {
    throw new Error(`Failed to load ${split} dataset (HTTP ${response.status})`);
  }
  const text = await response.text();
  return parseCsv(text);
}
