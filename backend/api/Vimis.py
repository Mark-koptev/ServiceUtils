from fastapi import APIRouter, Body, Depends

from schemas.Iam import SVimisPayload, SVimisResponse
from core.decorators import measure_time

from services.Iam import IamService

from api.dependencies.services import get_iam_service

router = APIRouter()


@router.post("/get_vimis", response_model=list[SVimisResponse])
@measure_time
async def vimis(
    vimis_payload: SVimisPayload, iam_service: IamService = Depends(get_iam_service)
) -> list[SVimisResponse]:
    result: list[SVimisResponse] = await iam_service.get_vimis(
        vimis_payload=vimis_payload
    )

    return result


@router.get("/percent-vimis-info")
@measure_time
async def percent_vimis_info(iam_service: IamService = Depends(get_iam_service)):
    result = await iam_service.get_all_percent_info()

    return result


@router.get("/percent-vimis/{name}")
@measure_time
async def percent_vimis(name: str, iam_service: IamService = Depends(get_iam_service)):
    result = await iam_service.get_percent_vimis(name)
    return result


@router.post("/vimis-by-event-ids", response_model=list[SVimisResponse])
@measure_time
async def vimis_by_event_ids(
    iam_service: IamService = Depends(get_iam_service),
    event_ids: list[int] = Body(default=[], description="Номера случаев для поиска"),
    name: str = Body(default="ГП №63", description="Наименование ЛПУ"),
) -> list[SVimisResponse] | None:
    data: list[SVimisResponse] = await iam_service.get_vimis_by_event_ids(
        event_ids=event_ids, name=name
    )
    return data


@router.post("/vimis-docs-info")
@measure_time
async def vimis_docs_info(
    iam_service: IamService = Depends(get_iam_service),
    vimis_payload: SVimisPayload = Body(default=None),
):
    iam_info = await iam_service.get_vimis_docs_info(vimis_payload=vimis_payload)
    return iam_info
