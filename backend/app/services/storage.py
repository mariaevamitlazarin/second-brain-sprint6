import hashlib
import os
import shutil
import uuid
from pathlib import Path
from typing import Tuple

from fastapi import UploadFile

from app.core.config import get_settings

settings = get_settings()


def ensure_storage_dirs() -> None:
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    Path(settings.extracted_dir).mkdir(parents=True, exist_ok=True)


def calculate_sha256(file_path: str) -> str:
    sha256 = hashlib.sha256()
    with open(file_path, "rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            sha256.update(block)
    return sha256.hexdigest()


def save_upload_file(upload_file: UploadFile) -> Tuple[str, str, int, str]:
    ensure_storage_dirs()

    original_name = upload_file.filename or "uploaded-file"
    extension = Path(original_name).suffix.lower().replace(".", "") or "bin"
    stored_filename = "%s.%s" % (uuid.uuid4().hex, extension)
    destination = os.path.join(settings.upload_dir, stored_filename)

    with open(destination, "wb") as buffer:
        shutil.copyfileobj(upload_file.file, buffer)

    size_bytes = os.path.getsize(destination)
    sha256 = calculate_sha256(destination)
    return destination, stored_filename, size_bytes, sha256


def extracted_text_path(document_id: str) -> str:
    ensure_storage_dirs()
    return os.path.join(settings.extracted_dir, "%s.txt" % document_id)


def save_extracted_text(document_id: str, text: str) -> None:
    with open(extracted_text_path(document_id), "w", encoding="utf-8") as handle:
        handle.write(text or "")


def read_extracted_text(document_id: str) -> str:
    path = extracted_text_path(document_id)
    if not os.path.exists(path):
        return ""
    with open(path, "r", encoding="utf-8") as handle:
        return handle.read()
