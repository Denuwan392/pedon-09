// Document-only academic defense presentation builder.
// Reads frozen evidence from evidence.json; never trains or calls external APIs.
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Presentation, PresentationFile, registerPdfFontFace } from '@oai/artifact-tool';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const skill = process.env.PRESENTATIONS_SKILL_DIR;
const python = process.env.ARTIFACT_PYTHON;
const fontdir = process.env.PRESENTATION_FONT_DIR;
if (!skill || !python || !fontdir) {
  throw Error('Set PRESENTATIONS_SKILL_DIR, ARTIFACT_PYTHON, PRESENTATION_FONT_DIR and RUNTIME_NODE_MODULES.');
}

const { makeSpeakerNotesParagraphs, finalizePresentation } = await import(`${skill}/container_tools/artifact_tool_utils.mjs`);
const { defineLayoutSlot, fillLayoutSlot, addSlideNumber } = await import(`${skill}/container_tools/native_layout_slots.mjs`);

for (const [weight, file] of [[400, 'Arial.ttf'], [700, 'Arial Bold.ttf']]) {
  registerPdfFontFace({
    family: 'Arial',
    weight,
    style: 'normal',
    source: new Uint8Array(await fs.readFile(path.join(fontdir, file))),
  });
}

const d = JSON.parse(await fs.readFile(path.join(here, 'evidence.json'), 'utf8'));
const out = path.join(root, 'tmp/academic/deck-' + Date.now());
await fs.mkdir(out, { recursive: true });

const p = Presentation.create({ slideSize: { width: 1280, height: 720 } });

// Cohesive academic design system
const C = {
  bg: '#FAF8F4',       // Warm white canvas
  card: '#FFFFFF',     // Elevated card surface
  sageTint: '#EEF3EF', // Muted sage tint
  soilTint: '#F6EFEA', // Warm soil tint
  ink: '#1C2B25',      // Primary body text
  green: '#183D32',    // Forest green primary accent
  sage: '#4F6D62',     // Muted sage secondary accent
  neutral: '#9BA8A1',  // Neutral comparator bar color
  soil: '#8C5A3C',     // Soil-brown secondary accent
  border: '#D4DDD8',   // Hairline borders & rules
  muted: '#5D6D66',    // Captions & footers
};

const M = 64; // Consistent left/right margin (content width = 1152)
const CW = 1280 - 2 * M;

function txt(s, str, x, y, w, h, opts = {}) {
  const {
    size = 18,
    bold = false,
    color = C.ink,
    align = 'left',
    valign = 'top',
    name = 'Text',
    hyperlink = null,
  } = opts;
  const a = s.shapes.add({
    name,
    geometry: 'textbox',
    position: { left: x, top: y, width: w, height: h },
    fill: 'none',
    line: { fill: 'none', width: 0 },
  });
  a.text = str;
  a.text.style = {
    fontFamily: 'Arial',
    fontSize: `${size}pt`,
    bold,
    color,
    alignment: align,
    verticalAlignment: valign,
    insets: 0,
  };
  if (hyperlink) {
    a.hyperlink = { uri: hyperlink, isExternal: true };
  }
  return a;
}

function rect(s, x, y, w, h, opts = {}) {
  const {
    fill = C.card,
    border = C.border,
    borderWidth = 1,
    geometry = 'rect',
    text = '',
    size = 18,
    bold = false,
    color = C.ink,
    align = 'center',
    valign = 'middle',
  } = opts;
  const a = s.shapes.add({
    geometry,
    position: { left: x, top: y, width: w, height: h },
    fill,
    line: border === 'none' ? { fill: 'none', width: 0 } : { fill: border, width: borderWidth },
  });
  if (text) {
    a.text = text;
    a.text.style = {
      fontFamily: 'Arial',
      fontSize: `${size}pt`,
      bold,
      color,
      alignment: align,
      verticalAlignment: valign,
    };
  }
  return a;
}

function hline(s, x, y, w, color = C.border, width = 1) {
  return s.shapes.add({
    geometry: 'rect',
    position: { left: x, top: y, width: w, height: width },
    fill: color,
    line: { fill: 'none', width: 0 },
  });
}

function arrowRight(s, x, y, w = 28, color = C.green) {
  txt(s, '→', x, y, w, 36, { size: 22, bold: true, color, align: 'center', valign: 'middle' });
}

// Master & layout slots for consistent header, footer, and slide numbers
const master = p.masters.add('Academic defense');
addSlideNumber(master, {
  position: { left: 1176, top: 676, width: 40, height: 22 },
  style: { fontFamily: 'Arial', fontSize: '10.5pt', bold: true, color: C.green, alignment: 'right' },
});

const layout = p.layouts.add('Academic content');
layout.setParentLayoutId(master.id);
const titleSlot = defineLayoutSlot(layout, {
  name: 'Title',
  type: 'title',
  index: 0,
  position: { left: M, top: 28, width: CW, height: 48 },
  style: { fontFamily: 'Arial', fontSize: '32pt', bold: true, color: C.green },
});
const subSlot = defineLayoutSlot(layout, {
  name: 'Subtitle',
  type: 'subtitle',
  index: 1,
  position: { left: M, top: 82, width: CW, height: 30 },
  style: { fontFamily: 'Arial', fontSize: '16.5pt', color: C.sage },
});
const footerSlot = defineLayoutSlot(layout, {
  name: 'Source',
  type: 'body',
  index: 2,
  position: { left: M, top: 676, width: 1090, height: 22 },
  style: { fontFamily: 'Arial', fontSize: '10pt', color: C.muted },
});

const notes = [];
function note(s, seconds, cues, sources) {
  s.speakerNotes.text = makeSpeakerNotesParagraphs({ cues: [`Timing: ${seconds} seconds.`, ...cues], sources });
  notes.push({ slide: p.slides.items.length, seconds, cues, sources });
}

function page(title, sub, source) {
  const s = p.slides.add({ layoutId: layout.id });
  s.background.fill = C.bg;
  hline(s, 0, 0, 1280, C.green, 5);
  fillLayoutSlot(s, titleSlot, title);
  fillLayoutSlot(s, subSlot, sub);
  hline(s, M, 666, CW, C.border, 1);
  fillLayoutSlot(s, footerSlot, `${source}   |   PEDON-09 · P. R.K. M. D. D. WIJESINGHE (235546A)`);
  return s;
}

// ============================================================================
// SLIDE 1: TITLE
// ============================================================================
let s = p.slides.add();
s.background.fill = C.bg;
hline(s, 0, 0, 1280, C.green, 6);
rect(s, 0, 6, 16, 714, { fill: C.green, border: 'none' });

txt(s, 'PEDON-09  ·  CM3720 – MACHINE LEARNING', M, 64, 740, 26, {
  size: 13, bold: true, color: C.soil,
});
txt(
  s,
  'Explainable Estimation of Topsoil Carbon\nConcentration in Sri Lankan Paddy Ecosystems',
  M, 102, 756, 134,
  { size: 30, bold: true, color: C.green, name: 'Title' },
);
txt(s, 'Using Explainable Boosting Machines', M, 250, 740, 36, {
  size: 22, bold: true, color: C.sage,
});
hline(s, M, 306, 160, C.soil, 3);
txt(
  s,
  'Interpretable additive modeling across nine environmental predictors.',
  M, 330, 720, 34,
  { size: 17.5, color: C.ink },
);

// Author & Institution Card (Bottom-Left)
rect(s, M, 430, 730, 166, { fill: C.card, border: C.border });
rect(s, M, 430, 6, 166, { fill: C.green, border: 'none' });
txt(s, 'P. R.K. M. D. D. WIJESINGHE', M + 26, 448, 680, 32, { size: 21, bold: true, color: C.green });
txt(s, 'INDEX: 235546A   |   CM3720 – Machine Learning', M + 26, 486, 680, 28, { size: 16, bold: true, color: C.soil });
txt(s, 'Faculty of Information Technology, University of Moratuwa', M + 26, 522, 680, 26, { size: 15, color: C.ink });
txt(s, '6 December 2026', M + 26, 554, 680, 22, { size: 13, color: C.muted });

// Right KPI Summary Column (Balanced framing, concise labels)
rect(s, 840, 114, 376, 482, { fill: C.sageTint, border: C.border });
const kpis = [
  ['987', 'Paddy Soil Profiles (888 / 99)', C.green],
  ['9', 'Environmental Predictors', C.green],
  ['1.3733 pp', 'Selected EBM RMSE (R² 0.6106)', C.green],
  ['3.30%', 'RMSE Gain vs. Random Forest', C.soil],
];
kpis.forEach(([val, lbl, col], idx) => {
  const y = 136 + idx * 112;
  rect(s, 864, y, 328, 96, { fill: C.card, border: C.border });
  txt(s, val, 882, y + 12, 292, 38, { size: 26, bold: true, color: col });
  txt(s, lbl, 882, y + 56, 292, 24, { size: 14, bold: true, color: C.ink });
});

txt(s, 'PEDON-09 Academic Defence', M, 676, 600, 22, { size: 10.5, color: C.muted });
txt(s, '1', 1176, 676, 40, 22, { size: 10.5, bold: true, color: C.green, align: 'right' });

note(
  s,
  25,
  [
    'Introduce PEDON-09: estimating topsoil total carbon concentration in Sri Lankan paddy soils using nine environmental covariates.',
    'Highlight the core question: accuracy matters, and native interpretability exposes how each estimate is formed without using a black-box post-hoc explainer.',
  ],
  ['Research report, Title & Introduction; https://github.com/Denuwan392/pedon-09'],
);

// ============================================================================
// SLIDE 2: DATASET
// ============================================================================
s = page(
  'Sri Lankan Paddy Soil Dataset',
  '987 laboratory topsoil observations across nine environmental predictors',
  'Source: Paranavithana et al. (2023), Mendeley Data V3 (CC BY 4.0); Geoderma Regional 36 (2024)',
);

// Left Column: Partitioning & Target Definition
rect(s, M, 146, 260, 188, { fill: C.card, border: C.border });
rect(s, M, 146, 260, 5, { fill: C.green, border: 'none' });
txt(s, '888', M + 20, 166, 220, 52, { size: 42, bold: true, color: C.green });
txt(s, 'Calibration Set', M + 20, 224, 220, 28, { size: 18, bold: true, color: C.ink });
txt(s, '788 CLHS + 100 nearby\nadditional samples for CV\nand model selection', M + 20, 256, 220, 68, { size: 14.5, color: C.muted });

rect(s, M + 280, 146, 260, 188, { fill: C.card, border: C.border });
rect(s, M + 280, 146, 260, 5, { fill: C.soil, border: 'none' });
txt(s, '99', M + 300, 166, 220, 52, { size: 42, bold: true, color: C.soil });
txt(s, 'Independent Set', M + 300, 224, 220, 28, { size: 18, bold: true, color: C.ink });
txt(s, 'Original stratified random\nholdout retained strictly\nfor single final evaluation', M + 300, 256, 220, 68, { size: 14.5, color: C.muted });

rect(s, M, 354, 540, 286, { fill: C.sageTint, border: C.border });
txt(s, 'TARGET VARIABLE DEFINITION', M + 22, 370, 496, 22, { size: 12, bold: true, color: C.sage });
txt(s, 'TC1: Topsoil Total Carbon (%)', M + 22, 396, 496, 28, { size: 18, bold: true, color: C.green });
txt(
  s,
  '• Sampled at 0–15 cm depth via dry combustion\n• Includes organic & inorganic carbon (distinct from SOC)\n• Concentration (% dry mass), not area carbon stock\n• Calibration range: 0.30% to 17.85%, median 2.03%\n• Right skew (3.38) drives larger RMSE than MAE',
  M + 22, 434, 496, 190,
  { size: 15, color: C.ink },
);

// Right Column: 9 Predictors Table / Cards
rect(s, 632, 146, 584, 494, { fill: C.card, border: C.border });
txt(s, 'NINE PRE-TABULATED ENVIRONMENTAL PREDICTORS', 656, 164, 536, 24, { size: 13, bold: true, color: C.green });

const groups = [
  [
    'Climate Predictors (5)',
    C.green,
    'Rainfal_N (mm/yr)  ·  VPD_N (kPa)\nTemp_N, Temp_Min_N, Temp_Max_N (°C)',
    'Strong temperature collinearity (VIF 3,305–13,211).',
  ],
  [
    'Terrain Predictors (3)',
    C.soil,
    'DEM_N (m)  ·  Slope_d_N (°)  ·  SAGA_WI_N (wetness)',
    'Topographic moisture retention & elevation climate gradients.',
  ],
  [
    'Vegetation Predictor (1)',
    C.sage,
    'Modis_N (MODIS Enhanced Vegetation Index)',
    'Canopy biomass proxy across paddy agro-ecological zones.',
  ],
];
groups.forEach(([heading, col, vars, noteTxt], i) => {
  const y = 200 + i * 114;
  rect(s, 656, y, 536, 102, { fill: C.bg, border: C.border });
  rect(s, 656, y, 5, 102, { fill: col, border: 'none' });
  txt(s, heading, 676, y + 10, 500, 24, { size: 15.5, bold: true, color: col });
  txt(s, vars, 676, y + 36, 500, 38, { size: 13.5, color: C.ink });
  txt(s, noteTxt, 676, y + 78, 500, 20, { size: 11.5, color: C.muted });
});

rect(s, 656, 550, 536, 76, { fill: C.soilTint, border: C.soil });
txt(
  s,
  'Leakage Guard: Lab pH, IDs, zone labels, and X/Y coordinates are excluded from predictors. Suffix _N is preserved as supplied without silent rescaling.',
  674, 560, 500, 56,
  { size: 12.5, bold: true, color: C.soil, valign: 'middle' },
);

note(
  s,
  35,
  [
    'Clarify that TC1 is topsoil total carbon concentration (0–15 cm), distinct from organic carbon or carbon stock per hectare.',
    'All 9 covariates come directly from the published dataset; the 888/99 partition is preserved from the original study rather than randomly re-split.',
  ],
  ['DATA_CARD.md; https://doi.org/10.17632/dnw2v82r8y.3'],
);

// ============================================================================
// SLIDE 3: METHODOLOGY
// ============================================================================
s = page(
  'Leakage-Safe Validation Pipeline',
  'Shared 5-fold coordinate-block cross-validation on calibration data only',
  'Source: src/pedon09/preprocessing.py, models/selection.json, reports/cv_assignments.csv',
);

const stages = [
  ['1. Calibration Pool', '888 Samples', 'Original Cal + Addi rows.\n99 holdout rows sealed\nuntil final scoring.', C.green, C.sageTint],
  ['2. Spatial Grouping', '108 Grid Blocks', '25,000-unit blocks in\nsource X/Y plane mapped\ninto 5 GroupKFold splits.', C.green, C.card],
  ['3. Fold-Local Prep', 'Zero Leakage', 'Median imputation & Linear\nStandardScaler fit strictly\ninside each training fold.', C.green, C.card],
  ['4. Selection & Test', 'Single Holdout Pass', 'Lowest mean CV RMSE\nfreezes winner; finalists\nfit on 888 & scored once.', C.soil, C.soilTint],
];

stages.forEach(([title, badge, body, col, fill], i) => {
  const x = M + i * 296;
  rect(s, x, 138, 264, 186, { fill, border: col === C.soil ? C.soil : C.border });
  rect(s, x, 138, 264, 5, { fill: col, border: 'none' });
  txt(s, title, x + 18, 154, 228, 26, { size: 16.5, bold: true, color: col });
  txt(s, badge, x + 18, 184, 228, 24, { size: 14.5, bold: true, color: C.ink });
  txt(s, body, x + 18, 216, 228, 96, { size: 14, color: C.ink });
  if (i < 3) arrowRight(s, x + 266, 214, 28, C.green);
});

// Two aligned detail panels below pipeline
rect(s, M, 344, 562, 228, { fill: C.card, border: C.border });
txt(s, 'CANDIDATE PROTOCOL (10 RUNS)', M + 22, 360, 518, 24, { size: 13.5, bold: true, color: C.green });
txt(
  s,
  '• 3 Baselines: Dummy, Linear Regression, Fixed Random Forest (300 trees)\n• 7 EBM Trials: additive, interactions (1–3), reduced-temperature test\n• All 10 models scored across identical 5 coordinate-block folds\n• Reduced-temperature trial (CV 1.0874) did not beat selected (1.0681)',
  M + 22, 392, 518, 164,
  { size: 14, color: C.ink },
);

rect(s, 654, 344, 562, 228, { fill: C.card, border: C.border });
txt(s, 'METHODOLOGICAL GUARANTEES', 676, 360, 518, 24, { size: 13.5, bold: true, color: C.soil });
txt(
  s,
  '• Zero full-dataset scaling, target outlier removal, or holdout peeking\n• Coordinate duplicates stay together inside the same CV fold\n• Selection manifest & SHA-256 hashes locked before holdout pass\n• Overlapping CIs do not imply a paired statistical significance test',
  676, 392, 518, 164,
  { size: 14, color: C.ink },
);

// Methodological boundary banner
rect(s, M, 590, CW, 56, { fill: C.soilTint, border: C.soil });
txt(
  s,
  'Methodological Caveat: Source CRS is unverified (groups are in source units, not confirmed km) without a spatial buffer; tuning uses non-nested 5-fold CV.',
  M + 20, 598, CW - 40, 40,
  { size: 13, bold: true, color: C.soil, valign: 'middle' },
);

note(
  s,
  40,
  [
    'Walk through the four-stage pipeline: coordinates define CV groups so nearby points do not leak across train and validation folds, yet coordinates never enter the model.',
    'Emphasize fold-local preprocessing and honest caveats: CRS is unverified and CV selection is non-nested.',
  ],
  ['src/pedon09/preprocessing.py; models/selection.json; reports/cv_assignments.csv'],
);

// ============================================================================
// SLIDE 4: EBM ARCHITECTURE
// ============================================================================
s = page(
  'Explainable Boosting Machine Architecture',
  'Generalized additive regression with nonlinear main effects and pairwise terms',
  'Sources: Lou et al. (KDD 2013); Nori et al. (2019); InterpretML 0.6.10 fitted parameters',
);

// Equation Hero Card
rect(s, M, 146, CW, 102, { fill: C.green, border: 'none' });
txt(s, 'IDENTITY-LINK ADDITIVE FORMULATION (SQUARED-ERROR OBJECTIVE)', M + 28, 160, 900, 22, {
  size: 11.5, bold: true, color: '#B7CEC4',
});
txt(s, 'ŷ(x)  =  β₀  +  ∑ fⱼ(xⱼ)  +  ∑ fⱼₖ(xⱼ, xₖ)', M + 28, 186, 700, 44, {
  size: 28, bold: true, color: '#FFFFFF',
});
txt(s, 'β₀ = 2.4132%  ·  9 main terms  ·  3 pairwise terms\nExact decomposition in target units (% TC1)', 770, 178, 420, 54, {
  size: 14, color: '#E4EDE8', align: 'right',
});

// 3-Stage Architecture Mechanism
const mech = [
  ['1. Feature Binning', 'Quantile discretization into\nmax 128 main bins (32 bins\nfor pairwise interactions).\nControls variance & detail.', C.sageTint],
  ['2. Gradient Boosting', 'Sequential small trees\n(max 3 leaves, min 12 samples)\nfitted to residual gradients\nat learning rate 0.04.', C.card],
  ['3. Bagging & Interactions', '4 outer bags stabilize shape\nfunctions; InterpretML 0.6.10\nadds greedy updates, cyclic\ngain & smoothing.', C.card],
];
mech.forEach(([title, body, fill], i) => {
  const x = M + i * 396;
  rect(s, x, 272, 360, 172, { fill, border: C.border });
  txt(s, title, x + 22, 290, 316, 28, { size: 18.5, bold: true, color: C.green });
  txt(s, body, x + 22, 328, 316, 104, { size: 15, color: C.ink });
  if (i < 2) arrowRight(s, x + 362, 340, 32, C.green);
});

// Bottom Split: Selected Hyperparameters + Learned Pairwise Interactions
rect(s, M, 466, 610, 178, { fill: C.card, border: C.border });
txt(s, 'SELECTED CONFIGURATION (ebm_interactions_3 · v1.0.0)', M + 22, 482, 566, 24, { size: 13, bold: true, color: C.green });
txt(
  s,
  'learning_rate: 0.04  ·  max_bins: 128  ·  outer_bags: 4\nmax_leaves: 3  ·  min_samples_leaf: 12  ·  max_rounds: 3000\ninteractions: 3  ·  max_interaction_bins: 32',
  M + 22, 514, 566, 72,
  { size: 14, color: C.ink },
);
txt(s, 'Calibration CV RMSE: 1.0681 pp   (lowest among all 7 EBM configurations)', M + 22, 600, 566, 26, {
  size: 13.5, bold: true, color: C.sage,
});

rect(s, 698, 466, 518, 178, { fill: C.soilTint, border: C.soil });
txt(s, 'SELECTED PAIRWISE INTERACTIONS (S = 3)', 720, 480, 474, 24, { size: 13, bold: true, color: C.soil });
txt(
  s,
  '1. DEM_N × Temp_N  (elevation–temperature coupling)\n2. Rainfal_N × Temp_Min_N  (moisture–coolness effect)\n3. Rainfal_N × VPD_N  (rainfall–evaporative demand)\nRemains inspectable as 2D surfaces, not black-box trees.',
  720, 512, 474, 118,
  { size: 13.5, color: C.ink },
);

note(
  s,
  40,
  [
    'Explain the identity-link EBM equation: each feature learns a binned shape function f_j(x_j), and three pairwise terms capture joint climate-terrain effects.',
    'Note that InterpretML 0.6.10 combines greedy updates with cyclic gain calculations and smoothing rather than pure round-robin boosting alone.',
  ],
  ['reports/ebm_interactions_3_parameters.json; reports/cv_results.csv; https://interpret.ml/docs/ebm.html'],
);

// ============================================================================
// SLIDE 5: EXPERIMENTAL RESULTS (Native Chart: Selected EBM highlighted)
// ============================================================================
s = page(
  'Independent Evaluation Results',
  'Selected EBM achieves lowest independent RMSE (n = 99), with modest margin over Random Forest',
  'Source: reports/independent_metrics.csv and reports/model_comparison.csv (Random Forest untuned)',
);

// Horizontal bar chart ordered bottom-to-top so Selected EBM sits at the top!
const order5 = ['dummy', 'linear', 'ebm_additive_1', 'random_forest', 'ebm_initial', 'ebm_interactions_3'];
const labels5 = ['Dummy', 'Linear regression', 'Additive EBM', 'Random Forest', 'Initial EBM', 'Selected EBM'];
const vals5 = order5.map((m) => Number(d.metrics.find((v) => v.model === m).rmse.toFixed(6)));

const chart5 = s.charts.add('bar', {
  position: { left: M, top: 150, width: 736, height: 422 },
  categories: labels5,
  series: [
    {
      name: 'Independent RMSE (pp)',
      values: vals5,
      fill: C.neutral,
      valuesFormatCode: '0.000',
    },
  ],
  barOptions: { direction: 'bar', gapWidth: 55 },
  hasLegend: false,
  xAxis: { numberFormatCode: '0.0', majorUnit: 0.5, max: 2.6, textStyle: { typeface: 'Arial', fontSize: '12.5pt' } },
  yAxis: { numberFormatCode: '0.0', majorUnit: 0.5, max: 2.6, textStyle: { typeface: 'Arial', fontSize: '13pt' } },
  dataLabels: {
    showValue: true,
    showCategoryName: false,
    showSeriesName: false,
    position: 'outEnd',
    numberFormatCode: '0.000',
    textStyle: { typeface: 'Arial', fontSize: '13pt', bold: true },
  },
  chartFill: C.card,
  plotAreaFill: C.card,
});

txt(s, 'Independent Test RMSE (percentage points) — lower is better', M, 578, 736, 22, {
  size: 12, color: C.muted, align: 'center',
});

// Right Summary Cards
rect(s, 828, 150, 388, 178, { fill: C.green, border: 'none' });
txt(s, 'SELECTED MODEL (ebm_interactions_3)', 852, 166, 340, 22, { size: 12, bold: true, color: '#B7CEC4' });
txt(s, 'RMSE   1.3733 pp', 852, 196, 340, 40, { size: 28, bold: true, color: '#FFFFFF' });
txt(s, 'MAE     0.8523 pp   |   R²   0.6106', 852, 244, 340, 26, { size: 16.5, bold: true, color: '#E4EDE8' });
txt(s, 'Calibration CV RMSE: 1.0681 pp   ·   MSE: 1.8859 pp²', 852, 282, 340, 24, { size: 12.5, color: '#CBE0D7' });

rect(s, 828, 346, 388, 134, { fill: C.sageTint, border: C.border });
txt(s, '3.30%', 852, 360, 140, 48, { size: 36, bold: true, color: C.green });
txt(s, 'Relative RMSE reduction\nvs. fixed Random Forest\n(1.4201 pp · MAE 0.8654)', 852, 412, 340, 60, {
  size: 14, color: C.ink,
});

rect(s, 828, 498, 388, 142, { fill: C.soilTint, border: C.soil });
txt(s, 'SCIENTIFIC INTERPRETATION', 852, 512, 340, 22, { size: 12, bold: true, color: C.soil });
txt(
  s,
  '• Initial EBM MAE (0.8509) is marginally lower\n• 95% bootstrap RMSE CI: [0.8192, 2.0301]\n• RF was untuned; superiority not claimed',
  852, 540, 340, 88,
  { size: 13.5, color: C.ink },
);

note(
  s,
  45,
  [
    'Highlight Selected EBM at the top (1.3733 pp RMSE, 0.8523 pp MAE, R² 0.6106) against the five neutral comparators.',
    'Be candid: the 3.30% RMSE edge over the fixed Random Forest is modest, Initial EBM has slightly better MAE, and broad bootstrap intervals do not establish statistical superiority.',
  ],
  ['reports/independent_metrics.csv; reports/model_comparison.csv'],
);

// ============================================================================
// SLIDE 6: EXPLAINABLE AI (Global Importance + Genuine SL-0001 Waterfall)
// ============================================================================
s = page(
  'Native Global & Local Explainability',
  'Training-weighted global term importance and exact SL-0001 additive decomposition',
  'Source: reports/global_importance.csv, reports/local_example.json, reports/explanation_validation.json',
);

// Left Panel: Native Global Importance Bar Chart (Top 6 terms)
txt(s, 'Global Feature Importance (mean |contribution|, pp)', M, 140, 548, 26, {
  size: 15.5, bold: true, color: C.green,
});
const topTerms6 = [
  ['DEM × Temp', d.importance.find((v) => v.term === 'DEM_N & Temp_N').importance],
  ['EVI (Modis_N)', d.importance.find((v) => v.term === 'Modis_N').importance],
  ['Min temp.', d.importance.find((v) => v.term === 'Temp_Min_N').importance],
  ['Mean temp.', d.importance.find((v) => v.term === 'Temp_N').importance],
  ['Max temp.', d.importance.find((v) => v.term === 'Temp_Max_N').importance],
  ['Elevation', d.importance.find((v) => v.term === 'DEM_N').importance],
  ['Rainfall', d.importance.find((v) => v.term === 'Rainfal_N').importance],
];
s.charts.add('bar', {
  position: { left: M, top: 172, width: 548, height: 396 },
  categories: topTerms6.map((x) => x[0]),
  series: [{
    name: 'Importance (pp)',
    values: topTerms6.map((x) => Number(x[1].toFixed(6))),
    fill: C.green,
    valuesFormatCode: '0.000',
  }],
  barOptions: { direction: 'bar', gapWidth: 55 },
  hasLegend: false,
  xAxis: { numberFormatCode: '0.0', majorUnit: 0.1, max: 0.58, textStyle: { typeface: 'Arial', fontSize: '12pt' } },
  yAxis: { numberFormatCode: '0.0', majorUnit: 0.1, max: 0.58, textStyle: { typeface: 'Arial', fontSize: '12.5pt' } },
  dataLabels: {
    showValue: true,
    showCategoryName: false,
    showSeriesName: false,
    position: 'outEnd',
    numberFormatCode: '0.000',
    textStyle: { typeface: 'Arial', fontSize: '12pt', bold: true },
  },
  chartFill: C.card,
  plotAreaFill: C.card,
});

// Right Panel: Genuine SL-0001 Additive Waterfall Chart (editable vector shapes)
rect(s, 636, 140, 580, 428, { fill: C.card, border: C.border });
txt(s, 'SL-0001 Local Additive Waterfall (% TC1)', 656, 154, 540, 26, {
  size: 15.5, bold: true, color: C.green,
});

// Compute exact SL-0001 waterfall steps from frozen evidence.json
const contribMap = Object.fromEntries(d.local.contributions.map((c) => [c.term, c.contribution]));
const otherSmall = contribMap['Modis_N'] + contribMap['Temp_Max_N'] + contribMap['Slope_d_N'];
const wfSteps = [
  { label: 'Intercept (β₀)', val: d.local.intercept, type: 'total' },
  { label: 'Elevation (DEM_N)', val: contribMap['DEM_N'], type: 'delta' },
  { label: 'Min temp. (Temp_Min_N)', val: contribMap['Temp_Min_N'], type: 'delta' },
  { label: 'Rain × Min temp.', val: contribMap['Rainfal_N & Temp_Min_N'], type: 'delta' },
  { label: 'Wetness (SAGA_WI_N)', val: contribMap['SAGA_WI_N'], type: 'delta' },
  { label: 'Rain × VPD', val: contribMap['Rainfal_N & VPD_N'], type: 'delta' },
  { label: 'VPD_N', val: contribMap['VPD_N'], type: 'delta' },
  { label: 'Rainfall (Rainfal_N)', val: contribMap['Rainfal_N'], type: 'delta' },
  { label: 'Mean temp. (Temp_N)', val: contribMap['Temp_N'], type: 'delta' },
  { label: 'DEM × Temp + 3 minor', val: contribMap['DEM_N & Temp_N'] + otherSmall, type: 'delta' },
  { label: 'Prediction (SL-0001)', val: d.local.prediction, type: 'total' },
];

const axLeft = 846;
const axW = 294;
const maxScale = 4.0;
const toPx = (v) => axLeft + (v / maxScale) * axW;

// Vertical gridlines & axis labels
for (const tick of [0, 1, 2, 3, 4]) {
  const tx = toPx(tick);
  hline(s, tx, 188, 1, '#EAEFED', 344);
  txt(s, `${tick}.0%`, tx - 20, 536, 40, 20, { size: 10.5, color: C.muted, align: 'center' });
}

let running = 0;
wfSteps.forEach((step, idx) => {
  const rowY = 192 + idx * 31;
  const isTotal = step.type === 'total';
  let xStart, xEnd, barColor, valStr;
  if (isTotal) {
    xStart = 0;
    xEnd = step.val;
    barColor = C.green;
    valStr = `${step.val.toFixed(3)}%`;
    if (idx === 0) running = step.val;
  } else {
    const prev = running;
    running += step.val;
    xStart = Math.min(prev, running);
    xEnd = Math.max(prev, running);
    barColor = step.val >= 0 ? '#2E6B56' : C.soil;
    valStr = `${step.val >= 0 ? '+' : ''}${step.val.toFixed(3)}`;
  }
  const bx = toPx(xStart);
  const bw = Math.max(3, toPx(xEnd) - bx);
  txt(s, step.label, 646, rowY, 192, 22, {
    size: 11, bold: isTotal, color: isTotal ? C.green : C.ink, align: 'right', valign: 'middle',
  });
  rect(s, bx, rowY + 2, bw, 18, { fill: barColor, border: 'none' });
  txt(s, valStr, toPx(xEnd) + 6, rowY, 68, 22, {
    size: 11, bold: isTotal, color: isTotal ? C.green : (step.val >= 0 ? C.green : C.soil), valign: 'middle',
  });
});

// Bottom Caution Strip across both panels
rect(s, M, 586, CW, 60, { fill: C.soilTint, border: C.soil });
txt(
  s,
  'Exact Native Arithmetic (not SHAP): All 888 calibration reconstructions match within 1e-10 tolerance. Severe temperature collinearity redistributes weights among temperature terms — treat attributions as model associations, not causal mechanisms.',
  M + 20, 594, CW - 40, 44,
  { size: 13.5, bold: true, color: C.soil, valign: 'middle' },
);

note(
  s,
  40,
  [
    'Left: global importance ranks rainfall first (0.475 pp), followed by elevation and temperature terms. Magnitude does not indicate positive or negative sign.',
    'Right: walk through the real SL-0001 waterfall from intercept 2.413% through positive terrain/interaction terms and negative climate terms to 3.188% exact.',
  ],
  ['reports/global_importance.csv; reports/local_example.json; reports/explanation_validation.json'],
);

// ============================================================================
// SLIDE 7: CLOUD MLOPS ARCHITECTURE
// ============================================================================
s = page(
  'Production Cloud MLOps Architecture',
  'Separated offline research, keyless OIDC deployment, and live Azure + Vercel serving',
  'Source: .github/workflows/deploy-azure.yml, models/release.json, frontend/vercel.json, run 47645109214',
);

// Tier 1: Offline Research (Top Banner)
rect(s, M, 136, CW, 120, { fill: C.sageTint, border: C.border });
txt(s, 'OFFLINE RESEARCH & EXPERIMENTATION (NEVER RUN IN PRODUCTION)', M + 20, 146, 700, 22, {
  size: 11.5, bold: true, color: C.sage,
});
const offNodes = [
  ['MLflow Tracking', '10 candidate runs, params,\nmetrics & dataset hashes'],
  ['Model Versioning', 'ebm_interactions_3 v1.0.0\nSHA-256 frozen manifest'],
  ['Reproducibility Guard', 'PEDON_OUTPUT_DIR isolates\nreproduction from artifacts'],
];
offNodes.forEach(([h, b], i) => {
  const x = M + 20 + i * 378;
  rect(s, x, 174, 350, 70, { fill: C.card, border: C.border });
  txt(s, h, x + 14, 180, 322, 20, { size: 13.5, bold: true, color: C.green });
  txt(s, b, x + 14, 204, 322, 34, { size: 11.5, color: C.muted });
  if (i < 2) arrowRight(s, x + 351, 192, 26, C.sage);
});

// Tier 2: Production CI/CD & Serving Pipeline
rect(s, M, 272, CW, 190, { fill: C.card, border: C.border });
txt(s, 'PRODUCTION CI/CD & PUBLIC INFERENCE PIPELINE', M + 20, 284, 700, 22, {
  size: 11.5, bold: true, color: C.green,
});
const prodNodes = [
  ['GitHub Actions', '4 checks pass:\n25 tests + Docker\nsmoke test'],
  ['Docker + GHCR', 'Non-root Python 3.11\nlinux/amd64 image\nimmutable SHA tag'],
  ['Azure ACA', 'East Asia · Consumption\n0.5 vCPU, 1 GiB, 0–2\nreplicas + JSON logs'],
  ['FastAPI Inference', 'Startup SHA-256 check\n/predict & /explain\nOpenAPI /docs'],
  ['Vercel Frontend', 'React 19 + TS + Zod\nSame-origin /api/*\nproxy (no CORS gap)'],
];
prodNodes.forEach(([h, b], i) => {
  const x = M + 20 + i * 226;
  const isLive = i >= 2;
  rect(s, x, 316, 204, 130, { fill: isLive ? C.sageTint : C.bg, border: isLive ? C.green : C.border });
  txt(s, h, x + 12, 328, 180, 24, { size: 14, bold: true, color: C.green, align: 'center' });
  txt(s, b, x + 12, 360, 180, 76, { size: 12.5, color: C.ink, align: 'center' });
  if (i < 4) arrowRight(s, x + 204, 362, 22, C.green);
});

// Tier 3: Security vs Inference Separation & Monitoring Limits
rect(s, M, 480, 562, 166, { fill: C.card, border: C.border });
rect(s, M, 480, 6, 166, { fill: C.green, border: 'none' });
txt(s, 'DEPLOYMENT AUTHENTICATION VS. PUBLIC INFERENCE', M + 22, 494, 520, 22, { size: 12.5, bold: true, color: C.green });
txt(
  s,
  '• GitHub OIDC + Entra ID + RBAC: short-lived tokens authenticate CI/CD deployment to rg-pedon09 (zero permanent client secrets)\n• Public Inference API: /predict and /explain are publicly accessible over HTTPS without end-user Entra tokens',
  M + 22, 524, 520, 108,
  { size: 13, color: C.ink },
);

rect(s, 654, 480, 562, 166, { fill: C.soilTint, border: C.soil });
txt(s, 'OPERATIONAL REALITIES & RESOLVED CHALLENGES', 676, 494, 520, 22, { size: 12.5, bold: true, color: C.soil });
txt(
  s,
  '• Monitoring Limit: Log Analytics tracks latency, errors & OOD warnings; drift requires new laboratory TC1 ground truth\n• Resolved Fixes: East Asia fallback, OIDC environment subject alignment, frozen SL-0001 fixture & Vercel /api/* proxy',
  676, 524, 520, 108,
  { size: 13, color: C.ink },
);

note(
  s,
  45,
  [
    'Contrast offline training (MLflow + SHA-256 frozen artifact) with online serving (FastAPI + Docker + GHCR + Azure Container Apps East Asia + Vercel React UI).',
    'Clearly separate deployment security (GitHub OIDC + Entra ID + RBAC scoped to rg-pedon09) from public HTTPS inference, and mention operational monitoring limits.',
  ],
  ['.github/workflows/deploy-azure.yml; models/release.json; frontend/vercel.json; https://github.com/Denuwan392/pedon-09/actions/runs/47645109214'],
);

// ============================================================================
// SLIDE 8: CONCLUSION
// ============================================================================
s = page(
  'Conclusion, Limitations & Live System',
  'Competitive explainable estimation with clear boundaries and verified public hosting',
  'PEDON-09 Academic Defence · All scientific artifacts preserved at tag v1.0.0-assignment',
);

// Left Column: Key Findings & Limitations
rect(s, M, 146, 562, 344, { fill: C.card, border: C.border });
rect(s, M, 146, 562, 5, { fill: C.green, border: 'none' });
txt(s, 'KEY FINDINGS & SCIENTIFIC LIMITATIONS', M + 22, 166, 518, 24, { size: 14, bold: true, color: C.green });
txt(
  s,
  '• Competitive Accuracy: Selected EBM (RMSE 1.3733 pp, R² 0.6106) improves 3.30% over untuned Random Forest with exact local decomposition.\n• High-Carbon Underestimation: Near-zero overall bias (-0.0153 pp) hides -2.3074 pp mean error on sites with TC1 ≥ 5% (17.26% predicted ~8.26%).\n• Multicollinearity & Spatial Limits: Temperature VIFs (3,305–13,211) redistribute weights; unverified CRS, n=99 holdout & untuned RF constrain generalization.',
  M + 22, 200, 518, 272,
  { size: 15, color: C.ink },
);

// Right Column: Future Work
rect(s, 654, 146, 562, 344, { fill: C.card, border: C.border });
rect(s, 654, 146, 562, 5, { fill: C.soil, border: 'none' });
txt(s, 'FUTURE RESEARCH DIRECTIONS', 676, 166, 518, 24, { size: 14, bold: true, color: C.soil });
txt(
  s,
  '• Spatial & Data Provenance: Confirm source coordinate reference system, apply buffered spatial cross-validation, and document VPD derivation.\n• Fair Benchmarking: Compare equally tuned Random Forest, gradient boosting, and penalized GAM baselines using nested cross-validation.\n• Production Ground-Truthing: Collect new matched laboratory TC1 samples — especially high-carbon paddy soils — to enable real accuracy and drift monitoring.',
  676, 200, 518, 272,
  { size: 15, color: C.ink },
);

// Bottom Live Demonstration Strip (Clickable links)
rect(s, M, 510, CW, 134, { fill: C.sageTint, border: C.green });
txt(s, 'LIVE DEMONSTRATION & REPOSITORY LINKS', M + 24, 524, 600, 22, { size: 12.5, bold: true, color: C.green });

txt(s, 'Frontend (Vercel):', M + 24, 554, 210, 24, { size: 14.5, bold: true, color: C.ink });
txt(s, d.frontend_url, M + 240, 554, 900, 24, {
  size: 14.5, bold: true, color: C.green, hyperlink: d.frontend_url,
});

txt(s, 'API Docs (Swagger):', M + 24, 584, 210, 24, { size: 14.5, bold: true, color: C.ink });
txt(s, d.api + '/docs', M + 240, 584, 900, 24, {
  size: 14.5, color: C.green, hyperlink: d.api + '/docs',
});

txt(s, 'GitHub Repository:', M + 24, 614, 210, 24, { size: 14.5, bold: true, color: C.ink });
txt(s, 'https://github.com/Denuwan392/pedon-09', M + 240, 614, 900, 24, {
  size: 14.5, color: C.green, hyperlink: 'https://github.com/Denuwan392/pedon-09',
});

note(
  s,
  30,
  [
    'Summarize both sides honestly: EBM is competitive and transparently decomposes predictions, yet high-carbon underestimation and multicollinearity remain material.',
    'Point examiners to the live Vercel frontend (https://pedon-09-frontend.vercel.app) and Swagger API for live SL-0001 verification.',
  ],
  [d.frontend_url, d.api + '/docs', 'https://github.com/Denuwan392/pedon-09'],
);

// Export PNG previews, candidate PPTX, validate package + layout
for (const [i, slide] of p.slides.items.entries()) {
  const b = await p.export({ slide, format: 'png', scale: 1 });
  await fs.writeFile(path.join(out, `slide-${i + 1}.png`), new Uint8Array(await b.arrayBuffer()));
}

const candidate = path.join(out, 'candidate.pptx');
await (await PresentationFile.exportPptx(p)).save(candidate);

// Highlight Selected EBM bar (index 5) in forest green #183D32 inside native chart1.xml
execFileSync(python, [
  '-c',
  `import zipfile, pathlib, xml.etree.ElementTree as ET
src = pathlib.Path(${JSON.stringify(candidate)})
tmp = src.with_suffix('.tmp.pptx')
NS_C = 'http://schemas.openxmlformats.org/drawingml/2006/chart'
NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
ET.register_namespace('c', NS_C)
ET.register_namespace('a', NS_A)
with zipfile.ZipFile(src, 'r') as zin, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == 'ppt/slides/charts/chart1.xml':
            root = ET.fromstring(data)
            ser = root.find('.//{%s}ser' % NS_C)
            dpt = ET.Element('{%s}dPt' % NS_C)
            idx = ET.SubElement(dpt, '{%s}idx' % NS_C, {'val': '5'})
            sp = ET.SubElement(dpt, '{%s}spPr' % NS_C)
            sf = ET.SubElement(sp, '{%s}solidFill' % NS_A)
            ET.SubElement(sf, '{%s}srgbClr' % NS_A, {'val': '183D32'})
            cat_idx = list(ser).index(ser.find('{%s}cat' % NS_C))
            ser.insert(cat_idx, dpt)
            data = ET.tostring(root, encoding='utf-8', xml_declaration=True)
        zout.writestr(item, data)
tmp.replace(src)`,
]);

const result = await finalizePresentation({
  workspaceDir: root,
  candidatePath: candidate,
  finalPath: path.join(out, 'PEDON09_Presentation.pptx'),
  pythonExecutable: python,
  integrityValidatorPath: path.join(skill, 'container_tools/inspect_presentation_package_integrity.py'),
  layoutValidatorPath: path.join(skill, 'container_tools/inspect_presentation_layout_geometry.py'),
  layoutArgs: ['--expected-slide-size-emu', '12192000,6858000', '--validate-bullet-geometry', '--cover-role', 'cover'],
  explicitTotalSlideCount: 8,
  requiredNativeChartOwnerSlides: [5, 6],
  requiredNativeTableOwnerSlides: [],
  fontPolicy: { basis: 'design', families: ['Arial'] },
  materializeLiteralChartWorkbooks: true,
  chartSources: {
    'ppt/slides/charts/chart1.xml': 'reports/independent_metrics.csv, all six finalists; RMSE in percentage points; original n=99 evaluation set.',
    'ppt/slides/charts/chart2.xml': 'reports/global_importance.csv; seven top terms, mean absolute native contribution in percentage points.',
  },
  verifyArtifactToolImport: true,
  receiptPath: path.join(root, 'tmp/academic', path.basename(out) + '-validation.json'),
});

// Export crisp PDF via LibreOffice Impress headless (preserves clean spacing + native hyperlinks)
const soffice = '/Users/denuwanwijesinghe/.cache/codex-runtimes/codex-primary-runtime/dependencies/native/libreoffice-headless/libreoffice/LibreOfficeDev.app/Contents/MacOS/soffice';
execFileSync(soffice, ['--headless', '--convert-to', 'pdf', '--outdir', out, path.join(out, 'PEDON09_Presentation.pptx')]);

await fs.writeFile(
  path.join(here, 'speaker_notes.md'),
  '# PEDON-09 five-minute speaker notes\n\nTotal: '
    + notes.reduce((a, n) => a + n.seconds, 0)
    + ' seconds.\n\n'
    + notes.map((n) => `## Slide ${n.slide} (${n.seconds} seconds)\n\n${n.cues.join('\n\n')}\n\nSources: ${n.sources.join('; ')}\n`).join('\n'),
);
await fs.writeFile(path.join(root, 'tmp/academic/latest-deck.txt'), out);
console.log(JSON.stringify({ out, slides: 8, validation: result.finalSha256 }));
