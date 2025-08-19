from fastapi import HTTPException
from core.logger import logger
from database import DatabaseFactory
from repositories.IEMK import IEMKRepository
from services.Proxy import ProxyService


class IEMKService:
    def __init__(
        self,
        db: DatabaseFactory,
        proxy: ProxyService,
        repository: IEMKRepository = IEMKRepository(),
    ) -> None:
        self.db = db
        self.repository = repository
        self.proxy_service = proxy

    async def get_portal_url(self, lpu_name: str, event_id: int) -> dict:
        """
        Получает person_id и client_id и запрашивает URL у прокси-сервиса
        """
        # Получение данных из БД
        session_maker = self.db.get_session_maker(lpu_name)
        async with session_maker() as session:
            db_data = await self.repository.get_person_and_client_ids(session, event_id)

        if not db_data or not db_data.get("execPerson_id") or not db_data.get("client_id"):
            logger.error(f"Данные для event_id={event_id} в ЛПУ '{lpu_name}' не найдены или неполны.")
            raise HTTPException(
                status_code=404,
                detail=f"Случай (Event) с id={event_id} не найден или для него не указан врач/пациент.",
            )

        person_id = db_data["execPerson_id"]
        client_id = db_data["client_id"]
        
        logger.info(f"Для event_id={event_id} найдены person_id={person_id}, client_id={client_id}. Отправляю запрос в прокси.")

        # Вызов прокси-сервиса
        response = await self.proxy_service.make_request(
            server_id=lpu_name,
            service_name="vista3",
            path="doctor_portal",
            method="GET",
            params={"person_id": person_id, "client_id": client_id},
        )
        
        return response