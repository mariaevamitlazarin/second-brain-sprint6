from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.document import Document, DocumentChunk
from app.schemas.search import SearchHit, SearchResponse
from app.services.chunking import short_snippet
from app.services.embeddings import embed_text

router = APIRouter(prefix="/search", tags=["search"])


@router.get("", response_model=SearchResponse)
def search_knowledge(
    q: str = Query(..., min_length=1),
    semantic: bool = Query(default=True),
    limit: int = Query(default=8, ge=1, le=30),
    db: Session = Depends(get_db),
):
    results: List[SearchHit] = []

    if semantic:
        query_vector = embed_text(q)
        distance_expr = DocumentChunk.embedding.cosine_distance(query_vector)
        rows = db.query(
            DocumentChunk,
            Document,
            distance_expr.label("distance"),
        ).join(Document, Document.id == DocumentChunk.document_id).filter(
            Document.status == "processed",
            DocumentChunk.embedding.isnot(None),
        ).order_by(distance_expr).limit(limit).all()

        for chunk, document, distance in rows:
            score = max(0.0, 1.0 - float(distance or 0.0))
            results.append(SearchHit(
                document_id=document.id,
                chunk_id=chunk.id,
                original_filename=document.original_filename,
                area=document.area,
                subject=document.subject,
                score=score,
                snippet=short_snippet(chunk.text),
            ))

        return SearchResponse(query=q, mode="semantic", total=len(results), results=results)

    like = "%%%s%%" % q
    rows = db.query(DocumentChunk, Document).join(Document).filter(
        Document.status == "processed",
        or_(DocumentChunk.text.ilike(like), Document.summary.ilike(like), Document.keywords.ilike(like)),
    ).limit(limit).all()

    for chunk, document in rows:
        results.append(SearchHit(
            document_id=document.id,
            chunk_id=chunk.id,
            original_filename=document.original_filename,
            area=document.area,
            subject=document.subject,
            score=1.0,
            snippet=short_snippet(chunk.text),
        ))

    return SearchResponse(query=q, mode="keyword", total=len(results), results=results)
