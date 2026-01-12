from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import get_db
from app.models.document import Document, DocumentChunk
from app.schemas.search import AskCitation, AskResponse
from app.services.chunking import short_snippet
from app.services.embeddings import embed_text

router = APIRouter(prefix="/ask", tags=["ask"])
settings = get_settings()


def _retrieve_context(db: Session, question: str, limit: int = 5):
    query_vector = embed_text(question)
    distance_expr = DocumentChunk.embedding.cosine_distance(query_vector)
    return db.query(
        DocumentChunk,
        Document,
        distance_expr.label("distance"),
    ).join(Document, Document.id == DocumentChunk.document_id).filter(
        Document.status == "processed",
        DocumentChunk.embedding.isnot(None),
    ).order_by(distance_expr).limit(limit).all()


def _fallback_answer(question: str, citations: List[AskCitation]) -> str:
    if not citations:
        return "I could not find relevant content in the current Second Brain database."

    pieces = []
    for index, citation in enumerate(citations[:3], start=1):
        pieces.append("%d. %s" % (index, citation.snippet))

    return (
        "Based on the most relevant stored content, these are the strongest retrieved excerpts for the question '%s':\n\n%s\n\n"
        "This is an extractive answer. Configure OPENAI_API_KEY to enable a synthesized LLM answer."
        % (question, "\n\n".join(pieces))
    )


def _llm_answer(question: str, context: str) -> str:
    if not settings.openai_api_key:
        raise RuntimeError("No OPENAI_API_KEY configured")
    from openai import OpenAI

    client = OpenAI(api_key=settings.openai_api_key)
    response = client.chat.completions.create(
        model=settings.llm_model,
        temperature=0.2,
        messages=[
            {
                "role": "system",
                "content": "You answer using only the supplied Second Brain context. Be concise. If the context is insufficient, say so.",
            },
            {
                "role": "user",
                "content": "Question:\n%s\n\nSecond Brain context:\n%s" % (question, context),
            },
        ],
    )
    return response.choices[0].message.content or "No answer was generated."


@router.get("", response_model=AskResponse)
def ask_my_brain(
    q: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
):
    rows = _retrieve_context(db, q, limit=5)
    citations: List[AskCitation] = []
    context_parts = []

    for chunk, document, distance in rows:
        snippet = short_snippet(chunk.text, limit=700)
        citations.append(AskCitation(
            document_id=document.id,
            original_filename=document.original_filename,
            chunk_id=chunk.id,
            snippet=snippet,
        ))
        context_parts.append("Document: %s\nArea: %s\nSubject: %s\nExcerpt: %s" % (
            document.original_filename,
            document.area or "",
            document.subject or "",
            snippet,
        ))

    context = "\n\n---\n\n".join(context_parts)
    mode = "extractive"
    try:
        answer = _llm_answer(q, context) if settings.openai_api_key else _fallback_answer(q, citations)
        if settings.openai_api_key:
            mode = "llm"
    except Exception:
        answer = _fallback_answer(q, citations)
        mode = "extractive"

    return AskResponse(question=q, answer=answer, mode=mode, citations=citations)
