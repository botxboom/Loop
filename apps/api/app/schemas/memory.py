from datetime import datetime
from typing import Any

from pydantic import BaseModel


class ExtractedData(BaseModel):
    category: str | None = None
    intent: str | None = None
    priority: str | None = None
    summary: str | None = None
    tags: list[str] | None = None
    entities: dict[str, list[str]] | None = None


class MemoryResponse(BaseModel):
    id: str
    user_id: str
    content_type: str
    status: str
    title: str | None = None
    source_url: str | None = None
    file_path: str | None = None
    thumbnail_path: str | None = None
    raw_text: str | None = None
    extracted_data: dict | None = None
    metadata: dict | None = None
    created_at: str | None = None
    updated_at: str | None = None
    accessed_at: str | None = None
    is_archived: bool = False


class UploadResponse(BaseModel):
    id: str
    status: str


class UpdateMemoryRequest(BaseModel):
    title: str | None = None
    metadata: dict[str, Any] | None = None
    is_archived: bool | None = None


class CreateMemoryRequest(BaseModel):
    content_type: str = "link"
    title: str | None = None
    source_url: str | None = None
    raw_text: str | None = None
    metadata: dict[str, Any] | None = None


class SearchResponse(BaseModel):
    items: list[MemoryResponse]
    total: int
    offset: int
    limit: int


class ErrorResponse(BaseModel):
    error: str
