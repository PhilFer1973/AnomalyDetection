from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[3]
SAMPLE_DATA_DIR = PROJECT_ROOT / "sample_data"


def ensure_sample_data_dir() -> Path:
    SAMPLE_DATA_DIR.mkdir(parents=True, exist_ok=True)
    return SAMPLE_DATA_DIR
