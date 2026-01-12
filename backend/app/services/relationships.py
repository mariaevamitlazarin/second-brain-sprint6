import uuid
from typing import List, Set

from sqlalchemy.orm import Session

from app.models.document import Document, DocumentRelationship


def _keyword_set(document: Document) -> Set[str]:
    if not document.keywords:
        return set()
    return set([item.strip().lower() for item in document.keywords.split(",") if item.strip()])


def refresh_relationships(db: Session, document: Document) -> None:
    db.query(DocumentRelationship).filter(
        DocumentRelationship.source_document_id == document.id
    ).delete()

    source_keywords = _keyword_set(document)
    if not source_keywords:
        db.commit()
        return

    other_documents: List[Document] = db.query(Document).filter(
        Document.id != document.id,
        Document.status == "processed",
    ).all()

    for other in other_documents:
        target_keywords = _keyword_set(other)
        if not target_keywords:
            continue
        intersection = source_keywords.intersection(target_keywords)
        union = source_keywords.union(target_keywords)
        score = float(len(intersection)) / float(len(union) or 1)
        same_area_bonus = 0.1 if document.area and document.area == other.area else 0.0
        final_score = min(1.0, score + same_area_bonus)

        if final_score >= 0.12:
            relationship = DocumentRelationship(
                id=str(uuid.uuid4()),
                source_document_id=document.id,
                target_document_id=other.id,
                relationship_type="related",
                score=final_score,
                reason="Shared keywords: %s" % ", ".join(sorted(list(intersection))[:8]),
            )
            db.add(relationship)

    db.commit()
