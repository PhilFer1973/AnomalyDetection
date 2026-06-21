from __future__ import annotations

import json
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[3]
UPLOAD_STORAGE_DIR = PROJECT_ROOT / "backend" / "storage" / "uploads"


def save_upload_file(upload_id: str, file_name: str, contents: bytes) -> Path:
    upload_dir = UPLOAD_STORAGE_DIR / upload_id
    upload_dir.mkdir(parents=True, exist_ok=True)
    file_path = upload_dir / file_name
    file_path.write_bytes(contents)
    (upload_dir / "metadata.json").write_text(json.dumps({"file_name": file_name}, indent=2), encoding="utf-8")
    return file_path


def load_upload_file(upload_id: str) -> tuple[str, bytes]:
    metadata_path = UPLOAD_STORAGE_DIR / upload_id / "metadata.json"
    if not metadata_path.exists():
        raise FileNotFoundError("Stored upload file was not found for this upload batch.")
    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
    file_name = metadata["file_name"]
    file_path = UPLOAD_STORAGE_DIR / upload_id / file_name
    return file_name, file_path.read_bytes()
