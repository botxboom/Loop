import asyncio
import json
import os
import sys

import redis.asyncio as redis

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import settings
from app.models.memory import Memory
from worker.ocr import OCRService
from worker.ai_pipeline import AIPipelineService
from worker.embeddings import EmbeddingService
from worker.scraper import ScraperService


async def process_memory(memory_id: str):
    from sqlalchemy import select
    from sqlalchemy.ext.asyncio import AsyncSession

    from app.core.database import async_session

    async with async_session() as session:
        result = await session.execute(select(Memory).where(Memory.id == memory_id))
        memory = result.scalar_one_or_none()
        if not memory:
            print(f"Memory {memory_id} not found")
            return

        try:
            memory.status = "processing"
            await session.commit()

            raw_text = None

            if memory.file_path:
                from app.services.storage import StorageService

                storage = StorageService()
                file_url = await storage.get_url(memory.file_path)
                import httpx
                async with httpx.AsyncClient() as client:
                    resp = await client.get(file_url)
                    if resp.status_code == 200:
                        image_bytes = resp.content
                        ocr = OCRService()
                        raw_text = ocr.extract_text(image_bytes)

            if not raw_text and memory.source_url:
                scraper = ScraperService()
                raw_text = await scraper.fetch_and_extract(memory.source_url)

            if raw_text:
                memory.raw_text = raw_text
                await session.commit()

                ai = AIPipelineService()
                extracted = await ai.extract(raw_text)
                memory.extracted_data = extracted
                await session.commit()

                emb = EmbeddingService()
                embed_text = f"{memory.title or ''} {raw_text[:2000]}"
                dense = emb.encode_dense(embed_text)
                memory.embedding = dense
                await session.commit()

            memory.status = "completed"
            await session.commit()
            print(f"Memory {memory_id} processed successfully")

        except Exception as e:
            memory.status = "failed"
            await session.commit()
            print(f"Failed to process memory {memory_id}: {e}")


async def worker_loop():
    from app.services.queue import get_redis

    client = await get_redis()
    print("Worker started, waiting for jobs...")

    while True:
        try:
            result = await client.brpop("loop:queue", timeout=30)
            if result is None:
                continue

            _, job_data = result
            if not job_data:
                continue

            job = json.loads(job_data)
            job_type = job.get("type")
            payload = job.get("payload")

            if job_type == "process_memory":
                await process_memory(payload)
            else:
                print(f"Unknown job type: {job_type}")

        except (redis.ConnectionError, redis.TimeoutError, OSError) as e:
            print(f"Redis connection error: {e}, reconnecting...")
            await asyncio.sleep(2)
            client = await get_redis()
        except Exception as e:
            print(f"Worker error: {e}")
            await asyncio.sleep(1)


if __name__ == "__main__":
    asyncio.run(worker_loop())
