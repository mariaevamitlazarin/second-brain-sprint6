# Sprint 6 Technical Notes — Document Detail + Knowledge Management

Sprint 6 adds the first human-curation layer to the Second Brain.

## Goal

The product should not only ingest files automatically. It should let the user inspect, correct, refine and govern each knowledge object.

## New backend model

A new table was added:

```text
document_versions
```

It stores lightweight events for:

- upload
- duplicate detection
- reprocess
- failed extraction
- manual metadata update

This creates a basic knowledge-history layer without introducing full file versioning yet.

## New endpoints

```text
PATCH /api/documents/{document_id}
GET   /api/documents/{document_id}/chunks
GET   /api/documents/{document_id}/related
GET   /api/documents/{document_id}/versions
```

## Frontend additions

A new route was added:

```text
/documents/[id]
```

The page includes:

- metadata editor
- summary editor
- keyword editor
- knowledge profile
- entity cloud
- related document panel
- chunk browser
- extracted text preview
- version history
- reprocess action

## Product implication

Sprint 6 moves the system from a pure ingestion/search prototype into a curated knowledge-management tool.

The system now follows this principle:

```text
AI suggests. The user curates. The graph reflects the curated knowledge.
```

## Known limitations

- No Alembic migrations yet.
- Version history tracks metadata snapshots, not full binary file versions.
- Related documents still depend on heuristic relationships and semantic similarity from Sprint 4/5.
- The document detail page is functional but should later receive better UX for very large PDFs.

## Recommended next step

Sprint 7 should strengthen RAG and citations so the Ask My Brain experience becomes more reliable and research-grade.
