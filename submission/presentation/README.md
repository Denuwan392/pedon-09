# PEDON-09 academic presentation source

Eight 16:9 slides, editable text/diagrams and two native charts with embedded
numeric workbooks. Speaker notes total 300 seconds. Final files are
`../PEDON09_Presentation.pptx` and `../PEDON09_Presentation.pdf`.

`evidence.json` copies the frozen recorded comparison, native global importance
and SL-0001 explanation. Chart workbooks round their backing values to six decimal
places for Excel interoperability; displayed labels use three. Scientific
conclusions and four-decimal metrics follow the original CSV files.

## Build

`build.mjs` uses the installed Codex Artifact Tool runtime and presentation
validation helpers. No npm installation or frontend tooling is required. Set:

- `PRESENTATIONS_SKILL_DIR`: installed presentations skill directory.
- `ARTIFACT_PYTHON`: bundled Python interpreter for package validators.
- `RUNTIME_NODE_MODULES`: bundled Node package directory.
- `PRESENTATION_FONT_DIR`: directory containing Arial.ttf and Arial Bold.ttf.

Run the bundled Node interpreter with `submission/presentation/build.mjs` from
the repository root, where the existing ignored node_modules link resolves the
Artifact Tool package. Builds go to a unique `tmp/academic/deck-*` directory.
The builder prints the location and writes `tmp/academic/latest-deck.txt`.
Review its slide PNGs and exported PDF before copying the validated PPTX and PDF
to `submission/`. The original final files are never overwritten by the builder.

Open the editable PPTX in PowerPoint to make ordinary changes without this
runtime. The source uses shared title/subtitle/footer layouts and a native body
slide-number field. Scientific diagrams and charts are editable; they are not
screenshots. Numerical chart snapshots are embedded rather than linked externally.

`speaker_notes.md` contains presenter cues and evidence sources; the same notes
are embedded in every slide. Native desktop PowerPoint rendering has not been
verified; validation uses Artifact Tool renders, package checks and PDF inspection.
See `../report/README.md` before adding a frontend URL.
