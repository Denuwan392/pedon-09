#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
mkdir -p build
if command -v tectonic >/dev/null 2>&1; then
  tectonic --keep-logs --keep-intermediates --outdir build main.tex
elif command -v latexmk >/dev/null 2>&1; then
  latexmk -pdf -interaction=nonstopmode -halt-on-error -outdir=build main.tex
else
  printf '%s\n' 'Install Tectonic or TeX Live with latexmk to compile this LaTeX report.' >&2
  exit 1
fi
printf '%s\n' 'Compiled build/main.pdf. Review before copying to ../PEDON09_Report.pdf.'
