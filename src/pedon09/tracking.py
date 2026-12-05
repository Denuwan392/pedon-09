"""Local MLflow tracking without a running tracking server."""
import subprocess
import mlflow
from pedon09.settings import ROOT


def configure_tracking() -> None:
    mlflow.set_tracking_uri((ROOT / "mlruns").as_uri())
    mlflow.set_experiment("PEDON-09")


def git_commit() -> str:
    result = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True)
    return result.stdout.strip() if result.returncode == 0 else "unavailable"
