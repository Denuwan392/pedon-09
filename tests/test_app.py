from streamlit.testing.v1 import AppTest
from pedon09.settings import ROOT


def test_all_application_sections_and_prediction() -> None:
    app = AppTest.from_file(str(ROOT / "app/streamlit_app.py"), default_timeout=30).run()
    assert not app.exception
    for page in ["Soil carbon prediction", "Prediction explanation", "Global model insights", "Model evaluation", "Dataset explorer", "About and methodology"]:
        app.sidebar.radio[0].set_value(page).run()
        assert not app.exception, page
        if page == "Soil carbon prediction":
            app.button[0].click().run()
            assert not app.exception
            assert "Estimated topsoil total carbon" in app.success[0].value
        if page == "Global model insights":
            app.selectbox[0].select("Rainfal_N & VPD_N").run()
            assert not app.exception
