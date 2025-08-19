from fastapi import APIRouter, Depends, Query
from schemas.Iam import (
    ECaseType,
    SEpicrisisPayload,
    SEpicrisisPercentInfo,
)
from core.decorators import measure_time
from services.Iam import IamService
from api.dependencies.services import get_iam_service

router = APIRouter()


@router.get("/percent-info", response_model=list[SEpicrisisPercentInfo])
@measure_time
async def get_epicrisis_percent_all(
    iam_service: IamService = Depends(get_iam_service),
):
    """Получение сводной статистики по эпикризам (Амбулаторный/Стационарный) для всех ЛПУ"""
    return await iam_service.get_epicrisis_percent_info()


@router.get("/percent-info/{name}", response_model=list[SEpicrisisPercentInfo])
@measure_time
async def get_epicrisis_percent_by_name(
    name: str,
    iam_service: IamService = Depends(get_iam_service),
):
    """Получение сводной статистики по эпикризам (Амбулаторный/Стационарный) для конкретного ЛПУ"""
    return await iam_service.get_epicrisis_percent_info(name=name)


@router.post("/docs-info", response_model=list[dict])
@measure_time
async def get_epicrisis_docs_info(
    payload: SEpicrisisPayload,
    iam_service: IamService = Depends(get_iam_service),
):
    """
    Получает детализацию по эпикризам и добавляет данные о статусах
    документов из БД
    """
    return await iam_service.get_epicrisis_docs_info(epicrisis_payload=payload)
