from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings

engine = create_async_engine(settings.database_url, echo=settings.debug)
async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    from app.models.user import User

    async with async_session() as session:
        result = await session.execute(select(User).where(User.id == "anonymous"))
        if not result.scalar_one_or_none():
            session.add(
                User(
                    id="anonymous",
                    email="anonymous@loop.local",
                    name="Anonymous",
                    created_at=datetime.now(timezone.utc),
                )
            )
            await session.commit()


async def get_session():
    async with async_session() as session:
        try:
            yield session
        finally:
            await session.close()
