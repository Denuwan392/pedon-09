# PEDON-09 dataset card

## Source and attribution

Paranavithana, Thilakshi; Karunaratne, Senani; Wimalathunge, Niranjan;
Malone, Brendan; Macdonald, Ben; Bishop, Thomas; Ratnayake, Renuka (2023).
*Raw dataset and R scripts for: Unravelling spatial drivers of topsoil total
carbon variability in tropical paddy soils of Sri Lanka*. Mendeley Data, V3.
DOI: https://doi.org/10.17632/dnw2v82r8y.3. Published 20 December 2023.
Source: https://data.mendeley.com/datasets/dnw2v82r8y/3.
Licence: [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
The workbook and original R script are redistributed unchanged under that licence.
Derived CSV files retain the same attribution and licence; no endorsement is implied.

Original research: Paranavithana et al. (2024), *Geoderma Regional* 36, e00745,
https://doi.org/10.1016/j.geodrs.2023.e00745. Table 1 supplies covariate units;
sections 2.2–2.3 describe sampling and laboratory measurements.

## Verified contents

The workbook has two sheets: `Mappling_SC_dataset_20210911` (987 rows, 15 columns)
and `Abbreviations` (15 descriptions). Nine environmental predictors are already
tabulated. `TC1` is laboratory topsoil total carbon concentration (%) at 0–15 cm.
This is not a direct soil organic carbon or carbon-stock measurement.
Carbon was determined by dry combustion; the paper describes oven-dry correction.

Calibration: 888 rows (`Cal`: 787, `Cal `: 1, `Addi`: 100). Independent evaluation:
99 rows (`Val`: 82, `val`: 17). Partition membership follows the original R script.
Calibration sampling used conditioned Latin hypercube sampling with nearby
additional sites; evaluation used design-based stratified random sampling.

## Preparation and dictionary

Run `python -m pedon09.data`. The original workbook and script are in `data/raw`.
The full typed dictionary is `data/processed/data_dictionary.csv`. Predictors:

| Column | Description | Unit (original article Table 1) |
|---|---|---|
| DEM_N | Elevation | m |
| Slope_d_N | Slope angle | degrees |
| SAGA_WI_N | SAGA wetness index | dimensionless |
| Rainfal_N | Mean annual rainfall | mm/year |
| Temp_N | Annual mean temperature | °C |
| Temp_Min_N | Annual minimum temperature | °C |
| Temp_Max_N | Annual maximum temperature | °C |
| VPD_N | Vapour pressure deficit, as labelled by source | kPa |
| Modis_N | MODIS enhanced vegetation index | dimensionless |

The source spells VPD as “vapour pressure deficient” and cites WorldClim.
Its exact derivation is not supplied; the original label and values are retained,
without independently asserting that it is a calculated atmospheric deficit.
EVI is described as an annual mean over 2005–2014. Climate reference dates are
not established by the supplied workbook. Features are not silently rescaled.

No missing cells or exact duplicate records were found. Two calibration records
share X/Y and covariates but differ in TC1 and pH. They are retained as distinct
measurements, assigned stable row identifiers, and placed in the same CV group.
No coordinates overlap between calibration and evaluation. Outliers are retained.
No target transformation, imputation, scaling or feature selection occurs during
data preparation. Model imputers/scalers are fitted within training folds only.

Original labels are preserved. Added columns: `sample_id` (source-order identifier),
`source_excel_row` (audit trace), `split` (normalized original partition).
`pH`, `Zone`, X/Y and identifiers are excluded from predictive inputs. pH requires
a soil measurement and is outside the environmental-only research objective.

## Coordinates and limitations

X/Y are projected-looking source coordinates, not longitude/latitude. Neither
the workbook nor the R script declares their CRS, and all nine supplied TIFFs
have no readable CRS metadata. No EPSG code is guessed and no raster extraction
is needed. Coordinate-block validation uses their original numeric plane only;
block widths must not be interpreted as verified physical distances. No basemap
or georeferenced map is claimed. Spatial dependence may remain across boundaries.

The source reports nominal 100 m raster resolution. `raw_inventory.json` records
all raw file checksums and inspected TIFF metadata. `metadata.json` records source
and derived CSV SHA-256 identifiers, row counts, missingness and decisions.
The independent table is never used for model fitting or tuning. Evaluation
target summaries are generated only after selection is frozen.

## Public derived data

[Calibration CSV](https://raw.githubusercontent.com/Denuwan392/pedon-09/main/data/processed/calibration.csv)
and [independent evaluation CSV](https://raw.githubusercontent.com/Denuwan392/pedon-09/main/data/processed/evaluation.csv).
Use for research and teaching in comparable Sri Lankan paddy environments.
Sampling coverage, correlated covariates, historical environmental layers and
unmeasured management practices limit generalization. Predictions do not replace
laboratory measurements, provide causal effects or quantify carbon stocks.
