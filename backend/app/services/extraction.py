from pathlib import Path
from typing import Dict, Tuple

import pandas as pd


class ExtractionError(Exception):
    pass


def extract_text(file_path: str, extension: str) -> Tuple[str, Dict]:
    extension = (extension or "").lower().replace(".", "")
    metadata = {}

    if extension == "pdf":
        return extract_pdf(file_path)
    if extension in ["txt", "md", "markdown"]:
        return extract_plain_text(file_path)
    if extension == "csv":
        return extract_csv(file_path)
    if extension in ["xlsx", "xls"]:
        return extract_excel(file_path)

    raise ExtractionError("Unsupported file extension: %s" % extension)


def extract_plain_text(file_path: str) -> Tuple[str, Dict]:
    path = Path(file_path)
    text = path.read_text(encoding="utf-8", errors="ignore")
    return text, {"source_type": "plain_text"}


def extract_pdf(file_path: str) -> Tuple[str, Dict]:
    try:
        import fitz  # PyMuPDF
    except Exception as exc:
        raise ExtractionError("PyMuPDF is not installed or could not be imported") from exc

    texts = []
    with fitz.open(file_path) as doc:
        page_count = doc.page_count
        for page in doc:
            texts.append(page.get_text("text"))

    return "\n\n".join(texts), {"source_type": "pdf", "page_count": page_count}


def extract_csv(file_path: str) -> Tuple[str, Dict]:
    df = pd.read_csv(file_path)
    text = df.to_csv(index=False)
    metadata = {
        "source_type": "csv",
        "row_count": int(df.shape[0]),
        "column_count": int(df.shape[1]),
        "columns": ", ".join([str(c) for c in df.columns]),
    }
    return text, metadata


def extract_excel(file_path: str) -> Tuple[str, Dict]:
    sheets = pd.read_excel(file_path, sheet_name=None)
    parts = []
    total_rows = 0
    max_columns = 0
    sheet_names = []

    for sheet_name, df in sheets.items():
        sheet_names.append(str(sheet_name))
        total_rows += int(df.shape[0])
        max_columns = max(max_columns, int(df.shape[1]))
        parts.append("Sheet: %s\n%s" % (sheet_name, df.to_csv(index=False)))

    metadata = {
        "source_type": "excel",
        "row_count": total_rows,
        "column_count": max_columns,
        "sheet_names": ", ".join(sheet_names),
    }
    return "\n\n".join(parts), metadata
