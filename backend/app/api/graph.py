from typing import Dict

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.document import Document, DocumentRelationship, Entity
from app.schemas.graph import GraphEdge, GraphNode, GraphResponse

router = APIRouter(prefix="/graph", tags=["graph"])


def _safe_id(prefix: str, value: str) -> str:
    clean = "".join([c.lower() if c.isalnum() else "-" for c in value or "unknown"]).strip("-")
    return "%s-%s" % (prefix, clean[:80] or "unknown")


@router.get("", response_model=GraphResponse)
def get_graph(db: Session = Depends(get_db)):
    nodes: Dict[str, GraphNode] = {}
    edges: Dict[str, GraphEdge] = {}

    brain_id = "brain-second-brain"
    nodes[brain_id] = GraphNode(id=brain_id, label="Second Brain", type="brain", metadata={})

    documents = db.query(Document).order_by(Document.created_at.desc()).limit(200).all()

    for document in documents:
        doc_id = "document-%s" % document.id
        nodes[doc_id] = GraphNode(
            id=doc_id,
            label=document.original_filename,
            type="document",
            metadata={"status": document.status, "document_id": document.id},
        )

        area_label = document.area or "Unclassified"
        area_id = _safe_id("area", area_label)
        nodes[area_id] = GraphNode(id=area_id, label=area_label, type="area", metadata={})
        edges["%s-%s" % (brain_id, area_id)] = GraphEdge(
            id="%s-%s" % (brain_id, area_id), source=brain_id, target=area_id, relationship="HAS_AREA", weight=1.0
        )
        edges["%s-%s" % (area_id, doc_id)] = GraphEdge(
            id="%s-%s" % (area_id, doc_id), source=area_id, target=doc_id, relationship="CONTAINS_DOCUMENT", weight=1.0
        )

        if document.subject:
            subject_id = _safe_id("subject", document.subject)
            nodes[subject_id] = GraphNode(id=subject_id, label=document.subject, type="subject", metadata={})
            edges["%s-%s" % (area_id, subject_id)] = GraphEdge(
                id="%s-%s" % (area_id, subject_id), source=area_id, target=subject_id, relationship="HAS_SUBJECT", weight=1.0
            )
            edges["%s-%s" % (subject_id, doc_id)] = GraphEdge(
                id="%s-%s" % (subject_id, doc_id), source=subject_id, target=doc_id, relationship="CONTAINS_DOCUMENT", weight=1.0
            )

        if document.duplicate_of:
            original_id = "document-%s" % document.duplicate_of
            edge_id = "%s-duplicate-%s" % (doc_id, original_id)
            edges[edge_id] = GraphEdge(id=edge_id, source=doc_id, target=original_id, relationship="DUPLICATE_OF", weight=1.0)

    entities = db.query(Entity).limit(300).all()
    for entity in entities:
        entity_id = _safe_id("entity", entity.label)
        doc_id = "document-%s" % entity.document_id
        nodes[entity_id] = GraphNode(
            id=entity_id,
            label=entity.label,
            type="entity",
            metadata={"entity_type": entity.entity_type, "occurrences": entity.occurrences},
        )
        edge_id = "%s-mentions-%s" % (doc_id, entity_id)
        edges[edge_id] = GraphEdge(id=edge_id, source=doc_id, target=entity_id, relationship="MENTIONS", weight=float(entity.occurrences))

    relationships = db.query(DocumentRelationship).limit(300).all()
    for rel in relationships:
        source_id = "document-%s" % rel.source_document_id
        target_id = "document-%s" % rel.target_document_id
        edge_id = "rel-%s" % rel.id
        edges[edge_id] = GraphEdge(id=edge_id, source=source_id, target=target_id, relationship=rel.relationship_type.upper(), weight=rel.score)

    return GraphResponse(nodes=list(nodes.values()), edges=list(edges.values()))
