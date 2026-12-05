"""Check the initial configuration and installable package contract."""

from pathlib import Path
import tomllib

import pedon09


def test_initial_configuration() -> None:
    """Keep artifact paths local and dataset metadata explicitly unverified."""
    repository_root = Path(__file__).resolve().parents[1]
    with (repository_root / "configs" / "default.toml").open("rb") as file:
        configuration = tomllib.load(file)

    assert pedon09.__doc__
    assert configuration["project"]["random_seed"] == 42
    assert configuration["dataset"]["schema_verified"] is False
    for relative_path in configuration["paths"].values():
        path = Path(relative_path)
        assert not path.is_absolute()
        assert ".." not in path.parts
        assert (repository_root / path).is_dir()
