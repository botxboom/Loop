import json

import redis.asyncio as redis

from app.core.config import settings


_client: redis.Redis | None = None


async def get_redis() -> redis.Redis:
    global _client
    if _client is None:
        _client = redis.from_url(
            settings.redis_url,
            decode_responses=True,
            socket_connect_timeout=10,
            socket_timeout=30,
            retry_on_timeout=True,
            health_check_interval=15,
        )
    try:
        await _client.ping()
    except Exception:
        _client = None
        return await get_redis()
    return _client


class QueueService:
    async def enqueue(self, job_type: str, payload: str) -> None:
        client = await get_redis()
        job = json.dumps({"type": job_type, "payload": payload})
        await client.lpush("loop:queue", job)
