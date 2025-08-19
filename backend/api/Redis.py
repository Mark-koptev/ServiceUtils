from fastapi import APIRouter, Depends

from services.Redis import RedisCacheService
from core.decorators import measure_time


from api.dependencies.services import get_redis_cache

router = APIRouter()


@router.get("/clear-cache")
@measure_time
async def clear_cache(
    redis_cache: RedisCacheService = Depends(get_redis_cache),
):
    await redis_cache.flush()
