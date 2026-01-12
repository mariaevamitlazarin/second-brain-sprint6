from datetime import datetime

from pgvector.sqlalchemy import Vector
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.core.config import get_settings
from app.db.base import Base

settings = get_settings()


class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, index=True)
    original_filename = Column(String, nullable=False)
    stored_filename = Column(String, nullable=True)
    file_extension = Column(String, nullable=False)
    mime_type = Column(String, nullable=True)
    size_bytes = Column(Integer, nullable=False, default=0)
    sha256 = Column(String, nullable=False, index=True)
    area = Column(String, nullable=True, index=True)
    subject = Column(String, nullable=True, index=True)
    source = Column(String, nullable=True)
    language = Column(String, nullable=True)
    status = Column(String, nullable=False, default="uploaded", index=True)
    duplicate_of = Column(String, nullable=True, index=True)
    summary = Column(Text, nullable=True)
    keywords = Column(Text, nullable=True)  # comma separated for Sprint 4 simplicity
    word_count = Column(Integer, nullable=False, default=0)
    text_length = Column(Integer, nullable=False, default=0)
    page_count = Column(Integer, nullable=True)
    row_count = Column(Integer, nullable=True)
    column_count = Column(Integer, nullable=True)
    sheet_names = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")
    entities = relationship("Entity", back_populates="document", cascade="all, delete-orphan")
    versions = relationship("DocumentVersion", back_populates="document", cascade="all, delete-orphan")


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(String, primary_key=True, index=True)
    document_id = Column(String, ForeignKey("documents.id"), nullable=False, index=True)
    chunk_index = Column(Integer, nullable=False)
    text = Column(Text, nullable=False)
    word_count = Column(Integer, nullable=False, default=0)
    embedding = Column(Vector(settings.embedding_dimensions), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    document = relationship("Document", back_populates="chunks")


class Entity(Base):
    __tablename__ = "entities"

    id = Column(String, primary_key=True, index=True)
    document_id = Column(String, ForeignKey("documents.id"), nullable=False, index=True)
    label = Column(String, nullable=False, index=True)
    entity_type = Column(String, nullable=False, default="concept")
    occurrences = Column(Integer, nullable=False, default=1)
    confidence = Column(Float, nullable=False, default=0.5)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    document = relationship("Document", back_populates="entities")


class DocumentRelationship(Base):
    __tablename__ = "document_relationships"

    id = Column(String, primary_key=True, index=True)
    source_document_id = Column(String, ForeignKey("documents.id"), nullable=False, index=True)
    target_document_id = Column(String, ForeignKey("documents.id"), nullable=False, index=True)
    relationship_type = Column(String, nullable=False, default="related")
    score = Column(Float, nullable=False, default=0.0)
    reason = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


class DocumentVersion(Base):
    __tablename__ = "document_versions"

    id = Column(String, primary_key=True, index=True)
    document_id = Column(String, ForeignKey("documents.id"), nullable=False, index=True)
    version_number = Column(Integer, nullable=False, default=1)
    event_type = Column(String, nullable=False, default="metadata_update")
    summary = Column(Text, nullable=True)
    area = Column(String, nullable=True)
    subject = Column(String, nullable=True)
    source = Column(String, nullable=True)
    keywords = Column(Text, nullable=True)
    note = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    document = relationship("Document", back_populates="versions")
