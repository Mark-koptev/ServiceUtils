from fastapi import APIRouter, Depends, Body, HTTPException
from typing import Any, Dict, List, Union
from core.decorators import measure_time
from services.SEMD import SEMDService
from api.dependencies.services import get_semd_service
from schemas.SEMD import (
    SCheckValidateResponse,
    SFormedSemdRequest,
    SFormedSemdResponse,
)
from schemas.Common import LpuDbNames

router = APIRouter()


@router.post("/{lpu_name}/data-by-events", response_model=List[SCheckValidateResponse])
@measure_time
async def get_check_validate_events_data(
    lpu_name: LpuDbNames,
    event_list: List[Union[int, str]] = Body(
        ..., description="Список Event.id для поиска", example=[12345, 67890]
    ),
    check_validate_service: SEMDService = Depends(get_semd_service),
) -> List[SCheckValidateResponse]:
    """
    Принимает название ЛПУ из пути и список event.id из тела,
    выполняет запрос в соответствующей БД и возвращает данные по схеме
    """
    event_ids_int = []
    for event_id in event_list:
        try:
            event_ids_int.append(int(event_id))
        except (ValueError, TypeError):
            pass

    if not event_ids_int:
        raise HTTPException(
            status_code=400,
            detail="Список event_id пуст или содержит некорректные значения",
        )

    return await check_validate_service.get_event_validation_details(
        lpu_name=lpu_name.value, event_ids=event_ids_int
    )


@router.post("/{lpu_name}/form", response_model=SFormedSemdResponse)
async def create_formed_semd(
    lpu_name: LpuDbNames,
    payload: SFormedSemdRequest = Body(...),
    semd_service: SEMDService = Depends(get_semd_service),
) -> SFormedSemdResponse:
    """
    Отправляет запрос на формирование СЭМД для указанного ЛПУ.
    Имя ЛПУ передается в пути.
    """

    return await semd_service.request_semd_formation(
        lpu_name=lpu_name.value, request_data=payload
    )
