import hashlib
import math
import re
from typing import List

from app.core.config import get_settings

settings = get_settings()


def _local_hash_embedding(text: str, dimensions: int) -> List[float]:
    vector = [0.0] * dimensions
    tokens = re.findall(r"\b\w+\b", (text or "").lower())
    if not tokens:
        return vector

    for token in tokens:
        digest = hashlib.sha256(token.encode("utf-8")).digest()
        index = int.from_bytes(digest[:4], "big") % dimensions
        sign = 1.0 if digest[4] % 2 == 0 else -1.0
        vector[index] += sign

    norm = math.sqrt(sum(value * value for value in vector)) or 1.0
    return [value / norm for value in vector]


def embed_text(text: str) -> List[float]:
    dimensions = settings.embedding_dimensions

    if settings.openai_api_key:
        try:
            from openai import OpenAI
            client = OpenAI(api_key=settings.openai_api_key)
            response = client.embeddings.create(
                model=settings.openai_embedding_model,
                input=(text or "")[:6000],
                dimensions=dimensions,
            )
            return response.data[0].embedding
        except Exception:
            # Sprint 4 should continue working even when the external API fails.
            pass

    return _local_hash_embedding(text, dimensions)
