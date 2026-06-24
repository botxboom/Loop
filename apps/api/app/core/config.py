from pydantic_settings import BaseSettings
from slowapi import Limiter
from slowapi.util import get_remote_address


class Settings(BaseSettings):
    app_name: str = "Loop API"
    debug: bool = False

    database_url: str = "postgresql+asyncpg://loop:loop@localhost:5432/loop"
    redis_url: str = "redis://localhost:6379/0"

    s3_endpoint_url: str = "http://localhost:9000"
    s3_access_key: str = "loopprocess"
    s3_secret_key: str = "loopprocess123"
    s3_bucket: str = "loop-memories"
    s3_region: str = "us-east-1"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash-lite"

    cors_origins: list[str] = ["http://localhost:3000"]

    max_file_size_mb: int = 50
    supported_content_types: list[str] = [
        "image/png", "image/jpeg", "image/webp",
        "application/pdf",
    ]

    @property
    def limiter(self) -> Limiter:
        return Limiter(key_func=get_remote_address)

    model_config = {"env_file": ".env", "env_prefix": "LOOP_", "extra": "ignore"}


settings = Settings()
