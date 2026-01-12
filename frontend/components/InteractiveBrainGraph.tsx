"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import cytoscape from "cytoscape";
import type { Core, ElementDefinition, EventObject, Stylesheet } from "cytoscape";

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

type GraphData = {
  nodes: GraphNode[];
  edges: GraphEdge[];
};

type SelectedElement =
  | { kind: "node"; data: Record<string, unknown> }
  | { kind: "edge"; data: Record<string, unknown> }
  | null;

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

const GRAPH_TYPES = ["brain", "area", "subject", "document", "entity"];

function getNodeColor(type: string) {
  if (type === "brain") return "#D463E6";
  if (type === "area") return "#885BD6";
  if (type === "subject") return "#467CD9";
  if (type === "document") return "#F8E26C";
  if (type === "entity") return "#51E697";
  return "#2EBCB6";
}

function getNodeSize(type: string) {
  if (type === "brain") return 68;
  if (type === "area") return 46;
  if (type === "subject") return 38;
  if (type === "document") return 26;
  if (type === "entity") return 20;
  return 22;
}

function buildElements(graph: GraphData, activeTypes: Set<string>, searchTerm: string): ElementDefinition[] {
  const normalizedSearch = searchTerm.trim().toLowerCase();

  const visibleNodes = graph.nodes.filter((node) => {
    const typeAllowed = activeTypes.has(node.type);
    if (!typeAllowed) return false;
    if (!normalizedSearch) return true;

    const searchable = [node.label, node.type, JSON.stringify(node.metadata || {})].join(" ").toLowerCase();
    return searchable.includes(normalizedSearch);
  });

  const visibleNodeIds = new Set(visibleNodes.map((node) => node.id));
  const visibleEdges = graph.edges.filter((edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target));

  const nodeElements: ElementDefinition[] = visibleNodes.map((node) => ({
    data: {
      id: node.id,
      label: node.label,
      type: node.type,
      color: getNodeColor(node.type),
      size: getNodeSize(node.type),
      ...node.metadata,
    },
  }));

  const edgeElements: ElementDefinition[] = visibleEdges.map((edge) => ({
    data: {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: edge.relationship,
      relationship: edge.relationship,
      weight: Math.max(1, Math.min(8, edge.weight || 1)),
    },
  }));

  return [...nodeElements, ...edgeElements];
}

const graphStyle: Stylesheet[] = [
  {
    selector: "core",
    style: {
      "selection-box-color": "#51E697",
      "selection-box-border-color": "#51E697",
      "selection-box-opacity": 0.18,
    },
  },
  {
    selector: "node",
    style: {
      width: "data(size)",
      height: "data(size)",
      "background-color": "data(color)",
      "border-color": "rgba(255,255,255,0.72)",
      "border-width": 1.2,
      "overlay-opacity": 0,
      label: "",
      color: "#F7F8FF",
      "font-size": 9,
      "font-weight": "700",
      "text-outline-color": "#171927",
      "text-outline-width": 3,
      "text-wrap": "ellipsis",
      "text-max-width": 118,
      "text-valign": "bottom",
      "text-halign": "center",
    },
  },
  {
    selector: "node[type = 'brain'], node[type = 'area'], node[type = 'subject']",
    style: {
      label: "data(label)",
    },
  },
  {
    selector: "node[type = 'brain']",
    style: {
      "font-size": 12,
      "text-max-width": 150,
      "border-width": 2,
    },
  },
  {
    selector: "node[type = 'document']",
    style: {
      color: "#171927",
      "text-outline-color": "#F8E26C",
      "text-outline-width": 0,
    },
  },
  {
    selector: "edge",
    style: {
      width: "data(weight)",
      "line-color": "rgba(255,255,255,0.22)",
      "target-arrow-color": "rgba(255,255,255,0.22)",
      "target-arrow-shape": "triangle",
      "curve-style": "bezier",
      "arrow-scale": 0.65,
      "overlay-opacity": 0,
      label: "",
    },
  },
  {
    selector: "edge[relationship = 'HAS_AREA'], edge[relationship = 'HAS_SUBJECT']",
    style: {
      "line-color": "rgba(248,226,108,0.62)",
      "target-arrow-color": "rgba(248,226,108,0.62)",
    },
  },
  {
    selector: "edge[relationship = 'CONTAINS_DOCUMENT']",
    style: {
      "line-color": "rgba(70,124,217,0.54)",
      "target-arrow-color": "rgba(70,124,217,0.54)",
    },
  },
  {
    selector: "edge[relationship = 'MENTIONS']",
    style: {
      "line-color": "rgba(81,230,151,0.42)",
      "target-arrow-color": "rgba(81,230,151,0.42)",
    },
  },
  {
    selector: "edge[relationship = 'DUPLICATE_OF']",
    style: {
      "line-color": "rgba(248,149,112,0.78)",
      "target-arrow-color": "rgba(248,149,112,0.78)",
      "line-style": "dashed",
    },
  },
  {
    selector: ":selected",
    style: {
      "border-color": "#F8E26C",
      "border-width": 3,
      "line-color": "#F8E26C",
      "target-arrow-color": "#F8E26C",
    },
  },
  {
    selector: ".faded",
    style: {
      opacity: 0.18,
    },
  },
  {
    selector: ".focused",
    style: {
      opacity: 1,
    },
  },
];

function formatMetadataValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function InteractiveBrainGraph() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cyRef = useRef<Core | null>(null);
  const [graph, setGraph] = useState<GraphData>({ nodes: [], edges: [] });
  const [activeTypes, setActiveTypes] = useState<Set<string>>(new Set(GRAPH_TYPES));
  const [searchTerm, setSearchTerm] = useState("");
  const [layoutName, setLayoutName] = useState<"cose" | "concentric" | "breadthfirst" | "circle">("cose");
  const [selectedElement, setSelectedElement] = useState<SelectedElement>(null);
  const [loading, setLoading] = useState(false);
  const [layoutVersion, setLayoutVersion] = useState(0);
  const [message, setMessage] = useState("");

  async function refreshGraph() {
    setLoading(true);
    setMessage("Loading graph...");
    try {
      const response = await fetch(`${API_URL}/api/graph`);
      const data = await response.json();
      setGraph({ nodes: data.nodes || [], edges: data.edges || [] });
      setMessage("Graph loaded.");
    } catch (error) {
      setMessage("Could not load graph. Check if the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshGraph();
  }, []);

  const elements = useMemo(() => buildElements(graph, activeTypes, searchTerm), [graph, activeTypes, searchTerm]);
  const visibleNodeCount = elements.filter((element) => !element.data?.source).length;
  const visibleEdgeCount = elements.filter((element) => element.data?.source).length;

  useEffect(() => {
    if (!containerRef.current) return;

    if (!cyRef.current) {
      cyRef.current = cytoscape({
        container: containerRef.current,
        elements,
        style: graphStyle,
        wheelSensitivity: 0.18,
        minZoom: 0.18,
        maxZoom: 3,
      });

      cyRef.current.on("tap", "node", (event: EventObject) => {
        const node = event.target;
        const neighborhood = node.closedNeighborhood();
        cyRef.current?.elements().addClass("faded");
        neighborhood.removeClass("faded").addClass("focused");
        setSelectedElement({ kind: "node", data: node.data() });
      });

      cyRef.current.on("tap", "edge", (event: EventObject) => {
        const edge = event.target;
        cyRef.current?.elements().removeClass("faded focused");
        edge.addClass("focused");
        edge.connectedNodes().addClass("focused");
        setSelectedElement({ kind: "edge", data: edge.data() });
      });

      cyRef.current.on("tap", (event: EventObject) => {
        if (event.target === cyRef.current) {
          cyRef.current?.elements().removeClass("faded focused");
          setSelectedElement(null);
        }
      });
    } else {
      cyRef.current.elements().remove();
      cyRef.current.add(elements);
    }

    const layoutOptions =
      layoutName === "cose"
        ? {
            name: "cose",
            animate: true,
            animationDuration: 580,
            fit: true,
            padding: 70,
            nodeRepulsion: 6200,
            idealEdgeLength: 130,
            edgeElasticity: 120,
            nestingFactor: 1.1,
            numIter: 1200,
          }
        : layoutName === "concentric"
          ? {
              name: "concentric",
              animate: true,
              animationDuration: 420,
              fit: true,
              padding: 70,
              minNodeSpacing: 42,
              concentric: (node: any) => {
                const type = node.data("type");
                if (type === "brain") return 5;
                if (type === "area") return 4;
                if (type === "subject") return 3;
                if (type === "document") return 2;
                return 1;
              },
              levelWidth: () => 1,
            }
          : layoutName === "breadthfirst"
            ? {
                name: "breadthfirst",
                directed: true,
                animate: true,
                animationDuration: 420,
                fit: true,
                padding: 70,
                spacingFactor: 1.35,
              }
            : {
                name: "circle",
                animate: true,
                animationDuration: 420,
                fit: true,
                padding: 70,
              };

    cyRef.current.layout(layoutOptions as any).run();
    cyRef.current.elements().removeClass("faded focused");
    setSelectedElement(null);

    return () => {
      // Cytoscape instance is kept alive between state updates for smoother interaction.
    };
  }, [elements, layoutName, layoutVersion]);

  useEffect(() => {
    return () => {
      cyRef.current?.destroy();
      cyRef.current = null;
    };
  }, []);

  function toggleType(type: string) {
    setActiveTypes((current) => {
      const next = new Set(current);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      if (next.size === 0) return current;
      return next;
    });
  }

  function fitGraph() {
    cyRef.current?.fit(undefined, 70);
  }

  function resetSelection() {
    cyRef.current?.elements().removeClass("faded focused");
    setSelectedElement(null);
  }

  return (
    <div className="brainWorkspace">
      <aside className="brainSidebar panel">
        <div>
          <p className="eyebrow">Interactive graph</p>
          <h2>Brain controls</h2>
          <p className="muted">Filter the knowledge graph by node type, search terms and layout mode.</p>
        </div>

        <div className="brainControlGroup">
          <label className="controlLabel">Search inside graph</label>
          <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Document, area, entity..." />
        </div>

        <div className="brainControlGroup">
          <label className="controlLabel">Node types</label>
          <div className="typeFilterGrid">
            {GRAPH_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={`typeFilter ${activeTypes.has(type) ? "active" : ""}`}
                onClick={() => toggleType(type)}
              >
                <i style={{ background: getNodeColor(type) }} />
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="brainControlGroup">
          <label className="controlLabel">Layout</label>
          <div className="layoutGrid">
            {(["cose", "concentric", "breadthfirst", "circle"] as const).map((layout) => (
              <button
                key={layout}
                type="button"
                className={`secondaryButton ${layoutName === layout ? "selectedButton" : ""}`}
                onClick={() => setLayoutName(layout)}
              >
                {layout}
              </button>
            ))}
          </div>
        </div>

        <div className="brainActions">
          <button type="button" onClick={refreshGraph} disabled={loading}>{loading ? "Loading..." : "Refresh"}</button>
          <button type="button" className="secondaryButton" onClick={() => setLayoutVersion((value) => value + 1)}>Re-layout</button>
          <button type="button" className="secondaryButton" onClick={fitGraph}>Fit</button>
          <button type="button" className="secondaryButton" onClick={resetSelection}>Clear</button>
        </div>

        <div className="graphStats stackedStats">
          <span>{graph.nodes.length} total nodes</span>
          <span>{graph.edges.length} total edges</span>
          <span>{visibleNodeCount} visible nodes</span>
          <span>{visibleEdgeCount} visible edges</span>
        </div>

        {message && <p className="message">{message}</p>}
      </aside>

      <section className="brainGraphSurface panel">
        <div className="brainGraphHeader">
          <div>
            <h1>Brain Graph</h1>
            <p className="muted">Cytoscape.js interactive visualization with zoom, pan, layout control and node inspection.</p>
          </div>
          <a className="secondaryButton linkButton" href="/">Back to dashboard</a>
        </div>
        <div ref={containerRef} className="cyGraph" aria-label="Interactive Second Brain graph" />
      </section>

      <aside className="nodeDetails panel">
        <p className="eyebrow">Selection</p>
        {!selectedElement ? (
          <div>
            <h2>No node selected</h2>
            <p className="muted">Click a node to highlight its neighborhood and inspect metadata. Click an edge to inspect a relationship.</p>
          </div>
        ) : (
          <div>
            <h2>{selectedElement.kind === "node" ? "Node details" : "Relationship details"}</h2>
            <div className="detailsTable">
              {Object.entries(selectedElement.data).map(([key, value]) => (
                <div key={key}>
                  <span>{key}</span>
                  <strong>{formatMetadataValue(value)}</strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
