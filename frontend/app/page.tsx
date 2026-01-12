"use client";

import { FormEvent, useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

type DocumentRecord = {
  id: string;
  original_filename: string;
  file_extension: string;
  area?: string | null;
  subject?: string | null;
  source?: string | null;
  language?: string | null;
  status: string;
  duplicate_of?: string | null;
  summary?: string | null;
  keywords?: string | null;
  word_count: number;
  text_length: number;
  page_count?: number | null;
  row_count?: number | null;
  column_count?: number | null;
  created_at: string;
};

type SearchHit = {
  document_id: string;
  chunk_id: string;
  original_filename: string;
  area?: string | null;
  subject?: string | null;
  score: number;
  snippet: string;
};

type AskCitation = {
  document_id: string;
  original_filename: string;
  chunk_id: string;
  snippet: string;
};

type AskResponse = {
  question: string;
  answer: string;
  mode: string;
  citations: AskCitation[];
};

type GraphNode = {
  id: string;
  label: string;
  type: string;
  metadata: Record<string, unknown>;
};

type GraphEdge = {
  id: string;
  source: string;
  target: string;
  relationship: string;
  weight: number;
};

export default function Home() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [area, setArea] = useState("");
  const [subject, setSubject] = useState("");
  const [source, setSource] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchHit[]>([]);
  const [question, setQuestion] = useState("");
  const [askResponse, setAskResponse] = useState<AskResponse | null>(null);
  const [graph, setGraph] = useState<{ nodes: GraphNode[]; edges: GraphEdge[] }>({ nodes: [], edges: [] });

  async function refreshDocuments() {
    const response = await fetch(`${API_URL}/api/documents`);
    const data = await response.json();
    setDocuments(data.documents || []);
  }

  async function refreshGraph() {
    const response = await fetch(`${API_URL}/api/graph`);
    const data = await response.json();
    setGraph(data);
  }

  useEffect(() => {
    refreshDocuments();
    refreshGraph();
  }, []);

  async function handleUpload(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setUploadMessage("Choose a file first.");
      return;
    }

    setLoading(true);
    setUploadMessage("Processing file...");

    const formData = new FormData();
    formData.append("file", file);
    if (area) formData.append("area", area);
    if (subject) formData.append("subject", subject);
    if (source) formData.append("source", source);

    try {
      const response = await fetch(`${API_URL}/api/documents/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      setUploadMessage(data.message || "Upload completed.");
      setFile(null);
      await refreshDocuments();
      await refreshGraph();
    } catch (error) {
      setUploadMessage("Upload failed. Check if the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(event: FormEvent) {
    event.preventDefault();
    if (!query.trim()) return;
    const response = await fetch(`${API_URL}/api/search?q=${encodeURIComponent(query)}&semantic=true`);
    const data = await response.json();
    setSearchResults(data.results || []);
  }

  async function handleAsk(event: FormEvent) {
    event.preventDefault();
    if (!question.trim()) return;
    const response = await fetch(`${API_URL}/api/ask?q=${encodeURIComponent(question)}`);
    const data = await response.json();
    setAskResponse(data);
  }

  return (
    <main className="pageShell">
      <section className="heroCard">
        <div>
          <p className="eyebrow">Second Brain · Sprint 6</p>
          <h1>Private knowledge graph with document curation, PostgreSQL, pgvector, semantic search and Cytoscape.js.</h1>
          <p className="heroText">
            Upload files, extract knowledge, curate documents, inspect chunks, search semantically, ask your knowledge base and navigate it through an interactive graph.
          </p>
        </div>
        <div className="statusPill">Sprint 6 running</div>
      </section>

      <section className="panel brainPanelWide brainLaunchPanel">
        <div className="panelHeader graphHeader">
          <div>
            <h2>Brain Graph</h2>
            <p className="muted">Sprint 6 keeps the Cytoscape.js graph and adds document detail pages for human curation and knowledge management.</p>
          </div>
          <div className="graphActions">
            <button type="button" onClick={refreshGraph}>Refresh stats</button>
            <a className="openBrainButton" href="/brain">Open interactive graph</a>
          </div>
        </div>
        <div className="brainLaunchGrid">
          <div className="brainLaunchCard">
            <strong>{graph.nodes.length}</strong>
            <span>nodes</span>
          </div>
          <div className="brainLaunchCard">
            <strong>{graph.edges.length}</strong>
            <span>edges</span>
          </div>
          <div className="brainLaunchCard">
            <strong>{graph.nodes.filter((node) => node.type === "document").length}</strong>
            <span>documents</span>
          </div>
          <div className="brainLaunchCard">
            <strong>{graph.nodes.filter((node) => node.type === "entity").length}</strong>
            <span>entities</span>
          </div>
        </div>
      </section>

      <section className="grid twoColumns">
        <form className="panel" onSubmit={handleUpload}>
          <h2>Upload content</h2>
          <p className="muted">PDF, MD, TXT, CSV, XLSX and XLS.</p>
          <label className="fileDrop">
            <input
              type="file"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              accept=".pdf,.md,.txt,.csv,.xlsx,.xls"
            />
            <span>{file ? file.name : "Choose file"}</span>
          </label>
          <div className="formRow">
            <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Area, optional" />
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject, optional" />
          </div>
          <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Source, optional" />
          <button disabled={loading}>{loading ? "Processing..." : "Upload and process"}</button>
          {uploadMessage && <p className="message">{uploadMessage}</p>}
        </form>

        <section className="panel brainSummaryPanel">
          <h2>Graph Structure</h2>
          <p className="muted">The graph API is active and feeds the full-width Brain Graph above.</p>
          <div className="graphStats stackedStats">
            <span>{graph.nodes.length} total nodes</span>
            <span>{graph.edges.length} total edges</span>
            <span>{graph.nodes.filter((node) => node.type === "document").length} documents</span>
            <span>{graph.nodes.filter((node) => node.type === "entity").length} entities</span>
          </div>
        </section>
      </section>

      <section className="grid twoColumns">
        <form className="panel" onSubmit={handleSearch}>
          <h2>Semantic Search</h2>
          <p className="muted">Uses pgvector over document chunks. Without an API key, it uses local deterministic embeddings.</p>
          <div className="searchRow">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your knowledge..." />
            <button>Search</button>
          </div>
          <div className="resultsList">
            {searchResults.map((result) => (
              <article key={result.chunk_id} className="resultCard">
                <strong>{result.original_filename}</strong>
                <small>{result.area || "No area"} · {result.subject || "No subject"} · score {result.score.toFixed(3)}</small>
                <p>{result.snippet}</p>
              </article>
            ))}
          </div>
        </form>

        <form className="panel" onSubmit={handleAsk}>
          <h2>Ask My Brain</h2>
          <p className="muted">Retrieves relevant chunks and answers with local extractive mode or optional LLM mode.</p>
          <div className="searchRow">
            <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask a question..." />
            <button>Ask</button>
          </div>
          {askResponse && (
            <article className="answerBox">
              <strong>Mode: {askResponse.mode}</strong>
              <p>{askResponse.answer}</p>
              <h3>Citations</h3>
              {askResponse.citations.map((citation) => (
                <small key={citation.chunk_id}>{citation.original_filename}: {citation.snippet.slice(0, 180)}...</small>
              ))}
            </article>
          )}
        </form>
      </section>

      <section className="panel">
        <div className="panelHeader">
          <div>
            <h2>Documents</h2>
            <p className="muted">Stored in PostgreSQL, with extracted text, chunks and curation pages.</p>
          </div>
          <button type="button" onClick={refreshDocuments}>Refresh</button>
        </div>
        <div className="documentGrid">
          {documents.map((document) => (
            <article key={document.id} className="documentCard">
              <div className="documentTop">
                <strong>{document.original_filename}</strong>
                <span className={`status ${document.status}`}>{document.status}</span>
              </div>
              <p>{document.summary || "No summary yet."}</p>
              <div className="metaLine">
                <span>{document.area || "Unclassified"}</span>
                <span>{document.subject || "No subject"}</span>
                <span>{document.word_count} words</span>
                {document.page_count ? <span>{document.page_count} pages</span> : null}
              </div>
              {document.keywords && <small>Keywords: {document.keywords}</small>}
              <a className="cardLink" href={`/documents/${document.id}`}>Open document detail</a>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
