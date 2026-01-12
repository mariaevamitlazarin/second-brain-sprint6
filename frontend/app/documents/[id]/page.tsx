"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

type Entity = {
  id: string;
  label: string;
  entity_type: string;
  occurrences: number;
  confidence: number;
};

type Chunk = {
  id: string;
  chunk_index: number;
  text: string;
  word_count: number;
};

type Version = {
  id: string;
  version_number: number;
  event_type: string;
  area?: string | null;
  subject?: string | null;
  source?: string | null;
  keywords?: string | null;
  note?: string | null;
  created_at: string;
};

type DocumentDetail = {
  id: string;
  original_filename: string;
  stored_filename?: string | null;
  file_extension: string;
  mime_type?: string | null;
  size_bytes: number;
  sha256: string;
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
  sheet_names?: string | null;
  created_at: string;
  updated_at: string;
  entities: Entity[];
  chunks: Chunk[];
  versions: Version[];
};

type RelatedDocument = {
  id: string;
  relationship_type: string;
  score: number;
  reason?: string | null;
  target_filename?: string | null;
  target_area?: string | null;
  target_subject?: string | null;
};

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("en", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export default function DocumentDetailPage({ params }: { params: { id: string } }) {
  const [document, setDocument] = useState<DocumentDetail | null>(null);
  const [related, setRelated] = useState<RelatedDocument[]>([]);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showFullText, setShowFullText] = useState(false);

  const [area, setArea] = useState("");
  const [subject, setSubject] = useState("");
  const [source, setSource] = useState("");
  const [keywords, setKeywords] = useState("");
  const [summary, setSummary] = useState("");
  const [note, setNote] = useState("");

  async function loadDocument() {
    setLoading(true);
    setMessage("Loading document...");
    try {
      const [documentResponse, relatedResponse, textResponse] = await Promise.all([
        fetch(`${API_URL}/api/documents/${params.id}`),
        fetch(`${API_URL}/api/documents/${params.id}/related`),
        fetch(`${API_URL}/api/documents/${params.id}/text`),
      ]);
      const documentData = await documentResponse.json();
      const relatedData = await relatedResponse.json();
      const textData = await textResponse.json();

      setDocument(documentData);
      setRelated(relatedData.relationships || []);
      setText(textData.text || "");
      setArea(documentData.area || "");
      setSubject(documentData.subject || "");
      setSource(documentData.source || "");
      setKeywords(documentData.keywords || "");
      setSummary(documentData.summary || "");
      setMessage("Document loaded.");
    } catch (error) {
      setMessage("Could not load document. Check if the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDocument();
  }, [params.id]);

  const previewText = useMemo(() => {
    if (!text) return "No extracted text available.";
    if (showFullText) return text;
    return text.slice(0, 3600);
  }, [text, showFullText]);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage("Saving curation...");
    try {
      const response = await fetch(`${API_URL}/api/documents/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ area, subject, source, keywords, summary, note }),
      });
      if (!response.ok) throw new Error("Update failed");
      setNote("");
      await loadDocument();
      setMessage("Document curation saved.");
    } catch (error) {
      setMessage("Could not save changes.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReprocess() {
    setLoading(true);
    setMessage("Reprocessing document...");
    try {
      const response = await fetch(`${API_URL}/api/documents/${params.id}/reprocess`, { method: "POST" });
      if (!response.ok) throw new Error("Reprocess failed");
      await loadDocument();
      setMessage("Document reprocessed.");
    } catch (error) {
      setMessage("Could not reprocess document.");
    } finally {
      setLoading(false);
    }
  }

  if (!document) {
    return (
      <main className="pageShell">
        <section className="panel">
          <p className="eyebrow">Document detail</p>
          <h1>Loading knowledge object</h1>
          <p className="muted">{message}</p>
          <a className="secondaryButton linkButton" href="/">Back to dashboard</a>
        </section>
      </main>
    );
  }

  return (
    <main className="pageShell documentDetailShell">
      <section className="heroCard documentHero">
        <div>
          <p className="eyebrow">Document detail · Sprint 6</p>
          <h1>{document.original_filename}</h1>
          <p className="heroText">Curate metadata, inspect extracted knowledge, review chunks, related documents, entities and version history.</p>
          <div className="metaLine">
            <span className={`status ${document.status}`}>{document.status}</span>
            <span>{document.area || "Unclassified"}</span>
            <span>{document.subject || "No subject"}</span>
            <span>{document.word_count} words</span>
            {document.page_count ? <span>{document.page_count} pages</span> : null}
          </div>
        </div>
        <div className="graphActions">
          <a className="secondaryButton linkButton" href="/">Dashboard</a>
          <a className="openBrainButton" href="/brain">Open Brain Graph</a>
        </div>
      </section>

      <section className="grid twoColumns detailGridTop">
        <form className="panel curationPanel" onSubmit={handleSave}>
          <h2>Human curation</h2>
          <p className="muted">Edit the knowledge classification without changing the original uploaded file.</p>
          <div className="formRow">
            <input value={area} onChange={(event) => setArea(event.target.value)} placeholder="Area" />
            <input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" />
          </div>
          <input value={source} onChange={(event) => setSource(event.target.value)} placeholder="Source" />
          <textarea value={keywords} onChange={(event) => setKeywords(event.target.value)} placeholder="Tags / keywords" />
          <textarea value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="Summary" className="largeTextarea" />
          <textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Version note, optional" />
          <div className="buttonRow">
            <button disabled={loading}>{loading ? "Saving..." : "Save curation"}</button>
            <button type="button" className="secondaryButton" onClick={handleReprocess} disabled={loading}>Reprocess</button>
          </div>
          {message && <p className="message">{message}</p>}
        </form>

        <section className="panel">
          <h2>Knowledge profile</h2>
          <div className="detailsTable">
            <div><span>ID</span><strong>{document.id}</strong></div>
            <div><span>Extension</span><strong>{document.file_extension}</strong></div>
            <div><span>Language</span><strong>{document.language || "—"}</strong></div>
            <div><span>Size</span><strong>{document.size_bytes} bytes</strong></div>
            <div><span>SHA-256</span><strong>{document.sha256}</strong></div>
            <div><span>Created</span><strong>{formatDate(document.created_at)}</strong></div>
            <div><span>Updated</span><strong>{formatDate(document.updated_at)}</strong></div>
          </div>
        </section>
      </section>

      <section className="grid twoColumns">
        <section className="panel">
          <h2>Entities</h2>
          <p className="muted">Concepts and entities extracted during processing.</p>
          <div className="entityCloud">
            {document.entities.length === 0 ? <span>No entities yet.</span> : null}
            {document.entities.map((entity) => (
              <span key={entity.id}>{entity.label} <small>{entity.occurrences}</small></span>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2>Related documents</h2>
          <p className="muted">Relationships generated from shared area, subject, entities and similarity.</p>
          <div className="relatedList">
            {related.length === 0 ? <p className="muted">No relationships yet.</p> : null}
            {related.map((item) => (
              <article key={item.id} className="resultCard">
                <strong>{item.target_filename || "Related document"}</strong>
                <small>{item.relationship_type} · score {item.score.toFixed(2)} · {item.target_area || "No area"} · {item.target_subject || "No subject"}</small>
                {item.reason ? <p>{item.reason}</p> : null}
              </article>
            ))}
          </div>
        </section>
      </section>

      <section className="panel">
        <div className="panelHeader">
          <div>
            <h2>Chunks</h2>
            <p className="muted">Extracted text split into searchable knowledge units.</p>
          </div>
          <span className="status processed">{document.chunks.length} chunks</span>
        </div>
        <div className="chunkGrid">
          {document.chunks.map((chunk) => (
            <article key={chunk.id} className="chunkCard">
              <strong>Chunk {chunk.chunk_index + 1}</strong>
              <small>{chunk.word_count} words</small>
              <p>{chunk.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid twoColumns">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h2>Extracted text</h2>
              <p className="muted">Preview of the full extracted text stored outside the database.</p>
            </div>
            <button type="button" className="secondaryButton" onClick={() => setShowFullText((value) => !value)}>
              {showFullText ? "Show preview" : "Show full text"}
            </button>
          </div>
          <pre className="textPreview">{previewText}{!showFullText && text.length > previewText.length ? "\n\n..." : ""}</pre>
        </section>

        <section className="panel">
          <h2>Version history</h2>
          <p className="muted">Basic history of uploads, reprocessing and manual curation events.</p>
          <div className="timeline">
            {document.versions.length === 0 ? <p className="muted">No version events yet.</p> : null}
            {document.versions.map((version) => (
              <article key={version.id} className="timelineItem">
                <strong>v{version.version_number} · {version.event_type}</strong>
                <small>{formatDate(version.created_at)}</small>
                <p>{version.note || "No note."}</p>
                <div className="metaLine">
                  <span>{version.area || "No area"}</span>
                  <span>{version.subject || "No subject"}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
