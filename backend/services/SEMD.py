import asyncio
from typing import List, Dict, Any
from database import DatabaseFactory
from repositories.SEMD import SEMDRepository
from schemas.SEMD import SCheckValidateResponse, SFormedSemdRequest, SFormedSemdResponse
from core.logger import logger
from services.Proxy import ProxyService
from fastapi import HTTPException


class SEMDService:
    def __init__(
        self,
        db: DatabaseFactory,
        proxy: ProxyService,
        repository: SEMDRepository = SEMDRepository()
    ) -> None:
        self.db = db
        self.repository = repository
        self.proxy_service = proxy

    async def get_event_validation_details(
        self, lpu_name: str, event_ids: List[int]
    ) -> List[SCheckValidateResponse]:
        """
        Получает детализацию событий для валидации из БД конкретного ЛПУ
        """
        db_name = lpu_name
        if not db_name:
            logger.warning(f"Не найдено сопоставление БД для ЛПУ: {lpu_name}")
            raise HTTPException(
                status_code=404, detail=f"База данных для ЛПУ '{lpu_name}' не найдена."
            )

        session_maker = self.db.get_session_maker(db_name)
        async with session_maker() as session:
            raw_data = await self.repository.get_semd_data_for_events(
                session=session, event_ids=event_ids
            )

        if not raw_data:
            return []

        response_list = []
        for record in raw_data:
            try:
                response_list.append(SCheckValidateResponse(**record))
            except Exception as e:
                logger.error(
                    f"Ошибка валидации Pydantic для записи: {record}. Ошибка: {e}"
                )
                continue

        return response_list

    async def request_semd_formation(
        self, lpu_name: str, request_data: SFormedSemdRequest
    ) -> SFormedSemdResponse:
        """
        Находит ID сервера по имени ЛПУ
        Вызывает метод репозитория для отправки запроса на формирование СЭМД
        Валидирует и возвращает ответ
        """
        server_id = lpu_name
        if not server_id:
            raise HTTPException(
                status_code=404,
                detail=f"Конфигурация для прокси-запроса к ЛПУ '{lpu_name}' не найдена.",
            )

        response = await self.proxy_service.make_request(
            server_id=server_id,
            service_name="vista3",
            path="semd",
            method="GET",
            params=request_data.model_dump(),
        )

        return SFormedSemdResponse(**response)
