from typing import Dict, List

from pydantic import BaseModel


class GraphNode(BaseModel):
    id: str
    label: str
    type: str
    metadata: Dict = {}


class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    relationship: str
    weight: float = 1.0


class GraphResponse(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]
