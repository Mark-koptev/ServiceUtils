from services.Redis import RedisCacheService, redis_cache
from services.Iam import IamService
from services.SEMD import SEMDService
from services.IEMK import IEMKService
from services.Proxy import proxy_service
from database import db


def get_redis_cache() -> RedisCacheService:
    return redis_cache


async def get_iam_service() -> IamService:
    service = IamService(db=db, redis_cache=redis_cache)
    await service.init()
    return service


def get_semd_service() -> SEMDService:
    service = SEMDService(db=db, proxy=proxy_service)
    return service


def get_iemk_service() -> IEMKService:
    service = IEMKService(db=db, proxy=proxy_service)
    return service