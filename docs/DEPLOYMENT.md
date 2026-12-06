# Streamlit Community Cloud deployment

## Status

The application passes local automated interaction tests and loads saved models.
A local HTTP health check is recorded in the final validation notes. No public
application URL has been verified. The available browser connection failed
(in-app session mismatch, followed by a Chrome connection timeout), preventing
access to the authenticated Cloud deployment interface. No deployment success
is claimed. No credentials are required by the prediction application itself.

## Deployment settings

1. Sign in at https://share.streamlit.io using the GitHub account with access to
   `Denuwan392/pedon-09`.
2. Choose **Create app**, then **Yup, I have an app**.
3. Repository: `Denuwan392/pedon-09`; branch: `main`;
   main file path: `app/streamlit_app.py`.
4. Open **Advanced settings**, select **Python 3.11**, then save.
5. Choose an available subdomain and click **Deploy**.
   - **Local artifact mode:** No secrets are needed; the app loads `models/selected_ebm.joblib` directly.
   - **Remote Cloud Run mode:** Open **Advanced settings -> Secrets** and set:
     ```toml
     PEDON_API_URL = "https://<your-cloud-run-service-url>"
     ```
     When `PEDON_API_URL` is configured, predictions and local explanations are routed exclusively to the Cloud Run FastAPI service (with no silent fallback to local inference on error).
6. After the application opens, visit **Soil carbon prediction**, leave example
   `SL-0001` selected and click **Estimate carbon**. Expected recorded example:
   approximately 3.188% total carbon, base approximately 2.413%, with an exact
   contribution sum. Also open the interaction chart and model evaluation page.
7. Copy the actual public URL into the README and report only after verifying it
   in a separate signed-out browser session.

Runtime dependencies are in `app/requirements.txt`, which includes
`requirements-runtime.txt`. Community Cloud searches the entry-point directory
before the repository root. Training dependencies and GIS inspectors are not
needed in the hosted app. `packages.txt` provides Linux `libgomp1` for the native
EBM runtime. Models are compressed Python/scikit-learn/InterpretML objects;
platform-specific native libraries are loaded from the installed Linux wheel.
The GitHub Actions workflow checks model loading and explanations on Ubuntu.
The app never fits models, downloads source rasters or calls generative AI APIs.

## Local startup

```sh
source .venv/bin/activate
streamlit run app/streamlit_app.py
```

Official instructions:
- https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/deploy
- https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/app-dependencies
- https://docs.streamlit.io/deploy/streamlit-community-cloud/manage-your-app/upgrade-python
