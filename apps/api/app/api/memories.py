import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_session
from app.models.memory import Memory
from app.schemas.memory import (
    CreateMemoryRequest,
    MemoryResponse,
    UpdateMemoryRequest,
    UploadResponse,
)
from app.services.storage import StorageService
from app.services.queue import QueueService
from app.schemas.memory import SearchResponse
from sqlalchemy import func, or_

router = APIRouter()


@router.post("", response_model=MemoryResponse, status_code=201)
async def create_memory(
    body: CreateMemoryRequest,
    user_id: str = "anonymous",
    session: AsyncSession = Depends(get_session),
):
    memory = Memory(
        user_id=user_id,
        content_type=body.content_type,
        title=body.title,
        source_url=body.source_url,
        raw_text=body.raw_text,
        metadata_json=body.metadata,
    )
    session.add(memory)
    await session.commit()

    if body.source_url or body.raw_text:
        queue = QueueService()
        await queue.enqueue("process_memory", str(memory.id))

    return MemoryResponse(**memory.to_dict())


@router.post("/upload", response_model=UploadResponse, status_code=201)
async def upload_memory(
    file: UploadFile = File(...),
    user_id: str = "anonymous",
    session: AsyncSession = Depends(get_session),
):
    if file.content_type not in settings.supported_content_types:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported content type: {file.content_type}. "
            f"Supported: {', '.join(settings.supported_content_types)}",
        )

    content = await file.read()
    if len(content) > settings.max_file_size_mb * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds {settings.max_file_size_mb}MB limit",
        )

    memory_id = uuid.uuid4()
    ext = file.filename.rsplit(".", 1)[-1] if file.filename else "png"
    file_path = f"{user_id}/{memory_id}.{ext}"

    storage = StorageService()
    await storage.upload(file_path, content, file.content_type)

    memory = Memory(
        id=memory_id,
        user_id=user_id,
        content_type=file.content_type.split("/")[-1],
        status="pending",
        file_path=file_path,
        title=file.filename,
    )
    session.add(memory)
    await session.commit()

    queue = QueueService()
    await queue.enqueue("process_memory", str(memory_id))

    return UploadResponse(id=str(memory_id), status="pending")


@router.get("/search", response_model=SearchResponse)
async def search_memories(
    q: str = Query(" ", min_length=0),
    category: str | None = Query(None),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    session: AsyncSession = Depends(get_session),
):
    query = select(Memory).where(Memory.is_archived == False)

    if category:
        query = query.where(
            Memory.extracted_data["category"].astext == category
        )

    q_stripped = q.strip()
    if q_stripped:
        search_filter = or_(
            Memory.title.ilike(f"%{q_stripped}%"),
            Memory.raw_text.ilike(f"%{q_stripped}%"),
            Memory.extracted_data["summary"].astext.ilike(f"%{q_stripped}%"),
        )
        query = query.where(search_filter)

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await session.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(Memory.created_at.desc()).offset(offset).limit(limit)
    result = await session.execute(query)
    memories = result.scalars().all()

    return SearchResponse(
        items=[MemoryResponse(**m.to_dict()) for m in memories],
        total=total,
        offset=offset,
        limit=limit,
    )


@router.get("/{memory_id}", response_model=MemoryResponse)
async def get_memory(
    memory_id: str,
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(select(Memory).where(Memory.id == memory_id))
    memory = result.scalar_one_or_none()
    if not memory:
        raise HTTPException(status_code=404, detail="Memory not found")

    memory.accessed_at = datetime.now(timezone.utc)
    await session.commit()

    return MemoryResponse(**memory.to_dict())


@router.patch("/{memory_id}", response_model=MemoryResponse)
async def update_memory(
    memory_id: str,
    body: UpdateMemoryRequest,
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(select(Memory).where(Memory.id == memory_id))
    memory = result.scalar_one_or_none()
    if not memory:
        raise HTTPException(status_code=404, detail="Memory not found")

    if body.title is not None:
        memory.title = body.title
    if body.metadata is not None:
        memory.metadata_json = body.metadata
    if body.is_archived is not None:
        memory.is_archived = body.is_archived

    await session.commit()
    return MemoryResponse(**memory.to_dict())


@router.delete("/{memory_id}", status_code=204)
async def delete_memory(
    memory_id: str,
    session: AsyncSession = Depends(get_session),
):
    result = await session.execute(select(Memory).where(Memory.id == memory_id))
    memory = result.scalar_one_or_none()
    if not memory:
        raise HTTPException(status_code=404, detail="Memory not found")

    storage = StorageService()
    if memory.file_path:
        await storage.delete(memory.file_path)
    if memory.thumbnail_path:
        await storage.delete(memory.thumbnail_path)

    await session.delete(memory)
    await session.commit()
