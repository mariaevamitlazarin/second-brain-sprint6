# Sprint 4 Technical Notes

## Goal

Move the Second Brain prototype from local JSON-style persistence to a real database and semantic retrieval architecture.

## Database model

### documents
Stores file-level metadata, processing status, classification, summary and high-level metadata.

### document_chunks
Stores chunks extracted from each document. Each chunk has a `vector(384)` embedding column for semantic search.

### entities
Stores extracted concepts, people, organizations and recurring named items.

### document_relationships
Stores calculated relationships between documents based on shared keywords and area similarity.

## Embeddings

Sprint 4 supports two modes:

1. Local deterministic embeddings
   - works without external API
   - useful for validating architecture
   - not deeply semantic

2. Optional API embeddings
   - enabled through `OPENAI_API_KEY`
   - falls back to local behavior if the API call fails

## Ask My Brain

The endpoint `/api/ask` performs retrieval over chunks and then answers in one of two modes:

- `extractive`: returns the strongest retrieved excerpts
- `llm`: synthesizes an answer using retrieved context when an API key is configured

## Graph API

The endpoint `/api/graph` returns graph-ready data:

- brain node
- area nodes
- subject nodes
- document nodes
- entity nodes
- duplicate edges
- related-document edges
- mentions edges

The visual Brain Graph still deserves a dedicated sprint using a graph library.
