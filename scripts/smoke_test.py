"""Reproducible smoke test for local, Docker, or Cloud Run PEDON-09 API endpoints."""
import argparse
import math
import sys

import requests

SL0001_PAYLOAD = {
    "DEM_N": 4.0,
    "Slope_d_N": 0.143239,
    "SAGA_WI_N": 13.8884001,
    "Rainfal_N": 1231.349976,
    "Temp_N": 28.0221996,
    "Temp_Min_N": 25.1609001,
    "Temp_Max_N": 30.8904991,
    "VPD_N": 2.89889,
    "Modis_N": 0.283243,
}
EXPECTED_SL0001_PREDICTION = 3.1876475663832786
EXPECTED_MODEL_SHA256 = "31b939c58bb31f2fe5b60429d16c592c5f1b12eb6c417cf06d729d9d4598bb51"


def run_smoke_test(base_url: str, timeout: float = 15.0) -> None:
    base = base_url.rstrip("/")

    health = requests.get(f"{base}/health", timeout=timeout)
    health.raise_for_status()
    assert health.json()["status"] == "ok", health.text

    ready = requests.get(f"{base}/ready", timeout=timeout)
    ready.raise_for_status()
    ready_data = ready.json()
    assert ready_data["status"] == "ready", ready.text
    assert ready_data["model_artifact_sha256"] == EXPECTED_MODEL_SHA256, ready_data

    info = requests.get(f"{base}/model/info", timeout=timeout)
    info.raise_for_status()
    info_data = info.json()
    assert info_data["model_name"] == "ebm_interactions_3", info.text
    assert info_data["model_artifact_sha256"] == EXPECTED_MODEL_SHA256, info_data

    pred = requests.post(f"{base}/predict", json=SL0001_PAYLOAD, timeout=timeout)
    pred.raise_for_status()
    pred_data = pred.json()
    assert math.isclose(pred_data["prediction"], EXPECTED_SL0001_PREDICTION, abs_tol=1e-4), pred_data

    exp = requests.post(f"{base}/explain", json=SL0001_PAYLOAD, timeout=timeout)
    exp.raise_for_status()
    exp_data = exp.json()
    reconstructed = exp_data["intercept"] + sum(c["contribution"] for c in exp_data["contributions"])
    assert math.isclose(reconstructed, exp_data["prediction"], abs_tol=1e-10), exp_data

    print(
        f"Smoke test passed for {base} | model={info_data['model_name']} "
        f"v{info_data['model_version']} | SL-0001={pred_data['prediction']:.6f}%"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", required=True, help="Base HTTPS or HTTP URL of the PEDON-09 API")
    parser.add_argument("--timeout", type=float, default=15.0)
    args = parser.parse_args()
    try:
        run_smoke_test(args.base_url, timeout=args.timeout)
    except Exception as exc:
        print(f"Smoke test failed: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
