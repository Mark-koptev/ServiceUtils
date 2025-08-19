from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession
from database import db


async def get_db_session(db_name: str) -> AsyncGenerator[AsyncSession, None]:
    session_maker = db.get_session_maker(db_name)
    async with session_maker() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()