"""Package the committed source without local environments or credentials."""
import hashlib
import json
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def main() -> None:
    output = ROOT / "submission/PEDON09_Source.zip"
    output.parent.mkdir(exist_ok=True)
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    subprocess.run(["git", "archive", "--format=zip", "--prefix=pedon-09/", "-o", str(output), commit], cwd=ROOT, check=True)
    with zipfile.ZipFile(output) as archive:
        names = archive.namelist()
        forbidden = {".git", ".venv", "venv", "node_modules", "__pycache__", ".pytest_cache", ".env", "secrets.toml", ".DS_Store"}
        if any(
            forbidden.intersection(Path(name).parts)
            or any(part.startswith(".env.") and part != ".env.example" for part in Path(name).parts)
            or name.endswith(".zip")
            for name in names
        ):
            raise ValueError("Unexpected private or generated file in source archive")
        required = [
            "README.md",
            "app/streamlit_app.py",
            "frontend/package.json",
            "frontend/src/App.tsx",
            "frontend/vercel.json",
            "src/pedon09/api.py",
            "src/pedon09/train.py",
            "Dockerfile.api",
            ".github/workflows/deploy-azure.yml",
            ".github/workflows/tests.yml",
            "models/selected_ebm.joblib",
            "models/release.json",
            "data/processed/calibration.csv",
            "data/processed/evaluation.csv",
            "data/raw/Mapping_SC_dataset_20210911.xlsx",
            "submission/PEDON09_Report.pdf",
            "submission/PEDON09_Conference.pdf",
            "submission/PEDON09_Conference.pptx",
            "docs/VIVA_GUIDE.md",
        ]
        for name in required:
            if "pedon-09/" + name not in names:
                raise ValueError(f"Missing submission file: {name}")
        if archive.testzip() is not None:
            raise ValueError("Archive integrity check failed")
    metadata = {"source_commit": commit, "sha256": hashlib.sha256(output.read_bytes()).hexdigest(), "bytes": output.stat().st_size, "entries": len(names), "integrity": "passed"}
    (output.parent / "SOURCE_PACKAGE.json").write_text(json.dumps(metadata, indent=2) + "\n")
    print(json.dumps(metadata, indent=2))

if __name__ == "__main__":
    main()
