from fastapi import APIRouter
from .Redis import router as redis
from .Vimis import router as vimis
from .Info import router as info
from .Epicrisis import router as epicrisis_router
from .Kitty import router as kitty_router
from .SEMD import router as check_validate_router
from .IEMK import router as iemk_router

router = APIRouter(prefix="/api")

router.include_router(redis, prefix="/redis", tags=["КЭШ"])
router.include_router(vimis, prefix="/vimis", tags=["ВИМИС ИАМ"])
router.include_router(info, prefix="/info", tags=["Инфа"])
router.include_router(epicrisis_router, prefix="/epicrisis", tags=["Эпикризы"])
router.include_router(check_validate_router, prefix="/semd", tags=["СЭМД"])
router.include_router(kitty_router, prefix="/kitty", tags=["Котики"])
router.include_router(iemk_router, prefix="/iemk", tags=["ИЭМК"])
__all__ = ["router"]
