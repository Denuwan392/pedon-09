import asyncio
import json

import pytest
import requests
from streamlit.testing.v1 import AppTest

from pedon09.api import app
from pedon09.data import load_split
from pedon09.inference import predict
from pedon09.remote_client import fetch_remote_status, predict_remote, resolve_api_url
from pedon09.settings import FEATURES, ROOT


def _asgi_call(method: str, path: str, body: dict | None = None) -> tuple[int, dict]:
    async def _run():
        raw_body = json.dumps(body).encode("utf-8") if body is not None else b""
        headers = [(b"content-type", b"application/json")] if body is not None else []
        scope = {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": method.upper(),
            "scheme": "http",
            "path": path,
            "raw_path": path.encode("ascii"),
            "query_string": b"",
            "headers": headers,
            "client": ("127.0.0.1", 0),
            "server": ("testserver", 80),
        }
        sent = False
        status_code = 500
        chunks: list[bytes] = []

        async def receive():
            nonlocal sent
            if not sent:
                sent = True
                return {"type": "http.request", "body": raw_body, "more_body": False}
            return {"type": "http.disconnect"}

        async def send(message):
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = message["status"]
            elif message["type"] == "http.response.body":
                chunks.append(message.get("body", b""))

        async with app.router.lifespan_context(app):
            await app(scope, receive, send)
        return status_code, json.loads(b"".join(chunks).decode("utf-8"))

    return asyncio.run(_run())


class _MockResponse:
    def __init__(self, status_code: int, payload: dict):
        self.status_code = status_code
        self._payload = payload
        self.text = str(payload)

    def raise_for_status(self):
        if self.status_code >= 400:
            raise requests.HTTPError(f"HTTP {self.status_code}", response=self)

    def json(self):
        return self._payload


def _wire_remote_to_asgi(monkeypatch):
    def fake_get(url: str, timeout: float = 5.0):
        path = "/" + url.split("://", 1)[1].split("/", 1)[1]
        status, data = _asgi_call("GET", path)
        return _MockResponse(status, data)

    def fake_post(url: str, json=None, timeout: float = 10.0):
        path = "/" + url.split("://", 1)[1].split("/", 1)[1]
        status, data = _asgi_call("POST", path, json)
        return _MockResponse(status, data)

    monkeypatch.setattr(requests, "get", fake_get)
    monkeypatch.setattr(requests, "post", fake_post)


def test_local_and_remote_inference_consistency(monkeypatch) -> None:
    _wire_remote_to_asgi(monkeypatch)
    calibration = load_split("calibration")
    sample = {k: float(v) for k, v in calibration.iloc[0][FEATURES].to_dict().items()}

    local_result = predict(sample)
    remote_result = predict_remote(sample, "https://pedon-09-api.example.run.app")

    assert remote_result["prediction"] == pytest.approx(local_result["prediction"], abs=1e-12)
    assert remote_result["intercept"] == pytest.approx(local_result["intercept"], abs=1e-12)
    assert remote_result["contributions"] == local_result["contributions"]
    assert remote_result["warnings"] == local_result["warnings"]

    status = fetch_remote_status("https://pedon-09-api.example.run.app")
    assert status["status"] == "ready"
    assert status["model_name"] == "ebm_interactions_3"


def test_remote_failure_does_not_fallback_silently(monkeypatch) -> None:
    calibration = load_split("calibration")
    sample = {k: float(v) for k, v in calibration.iloc[0][FEATURES].to_dict().items()}

    def raise_timeout(*args, **kwargs):
        raise requests.Timeout("timed out")

    monkeypatch.setattr(requests, "post", raise_timeout)
    with pytest.raises(RuntimeError, match="Local fallback is disabled"):
        predict_remote(sample, "https://pedon-09-api.example.run.app")

    def return_503(*args, **kwargs):
        return _MockResponse(503, {"detail": "unavailable"})

    monkeypatch.setattr(requests, "post", return_503)
    with pytest.raises(RuntimeError, match="HTTP 503"):
        predict_remote(sample, "https://pedon-09-api.example.run.app")


def test_streamlit_remote_mode_integration(monkeypatch) -> None:
    _wire_remote_to_asgi(monkeypatch)
    monkeypatch.setenv("PEDON_API_URL", "https://pedon-09-api.example.run.app")
    assert resolve_api_url() == "https://pedon-09-api.example.run.app"

    app = AppTest.from_file(str(ROOT / "app/streamlit_app.py"), default_timeout=30).run()
    assert not app.exception
    assert any("Remote Cloud Run API" in md.value for md in app.sidebar.markdown)

    app.sidebar.radio[0].set_value("Soil carbon prediction").run()
    app.button[0].click().run()
    assert not app.exception
    assert "via remote Cloud Run API" in app.success[0].value
