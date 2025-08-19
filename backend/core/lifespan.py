from contextlib import asynccontextmanager

from api.dependencies.services import get_redis_cache
from fastapi import FastAPI
from database import db

from core.logger import logger


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Сервис запущен")

    yield
    redis_cache = get_redis_cache()
    await redis_cache.close()
    await db.close_all()
    logger.info("Соединения с базами данных закрыты.")
    logger.info("Сервис завершил работу")
