from typing import List, Optional

from pydantic import BaseModel


class SearchHit(BaseModel):
    document_id: str
    chunk_id: str
    original_filename: str
    area: Optional[str]
    subject: Optional[str]
    score: float
    snippet: str


class SearchResponse(BaseModel):
    query: str
    mode: str
    total: int
    results: List[SearchHit]


class AskCitation(BaseModel):
    document_id: str
    original_filename: str
    chunk_id: str
    snippet: str


class AskResponse(BaseModel):
    question: str
    answer: str
    mode: str
    citations: List[AskCitation]
