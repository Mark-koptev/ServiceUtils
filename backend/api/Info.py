from core.decorators import measure_time
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from api.dependencies.database import get_db_session

router = APIRouter()


async def get_main_db_session() -> AsyncSession:
    async for session in get_db_session(db_name="main"):
        yield session


async def _get_lpu_list(session: AsyncSession) -> list[dict]:
    query = "select db_name, name from rbLPU order by name"
    from database import db

    lpu_list = await db.get_many(session=session, query=query)
    return lpu_list


@router.get("/lpu")
@measure_time
async def get_lpu(main_session: AsyncSession = Depends(get_main_db_session)):
    lpu_list = await _get_lpu_list(session=main_session)
    return lpu_list
