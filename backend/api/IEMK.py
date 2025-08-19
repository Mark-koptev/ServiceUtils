from fastapi import APIRouter, Depends, HTTPException
from schemas.Common import LpuDbNames
from services.IEMK import IEMKService
from api.dependencies.services import get_iemk_service
from typing import Any

router = APIRouter()


@router.get("/{lpu_name}/{event_id}/doctor-portal", response_model=Any)
async def get_doctor_portal_url_from_proxy(
    lpu_name: LpuDbNames,
    event_id: int,
    iemk_service: IEMKService = Depends(get_iemk_service),
):
    """
    Находит person_id и client_id по event_id в БД ЛПУ
    Делает запрос через прокси-сервис для получения URL портала врача
    Возвращает ответ от прокси-сервиса
    """
    if not event_id > 0:
        raise HTTPException(status_code=400, detail="Неверный event_id")

    response = await iemk_service.get_portal_url(
        lpu_name=lpu_name.value, event_id=event_id
    )
    
    return response