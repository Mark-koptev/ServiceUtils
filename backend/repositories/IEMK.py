from sqlalchemy.ext.asyncio import AsyncSession
from database import db
from typing import Optional, Dict


class IEMKRepository:
    async def get_person_and_client_ids(
        self, session: AsyncSession, event_id: int
    ) -> Optional[Dict]:
        """
        Получает execPerson_id и client_id для указанного Event.id
        """
        return await db.get_one(
            session=session, query=GET_IDS_QUERY, params={"event_id": event_id}
        )


GET_IDS_QUERY = """
SELECT
    e.execPerson_id,
    e.client_id
FROM Event e
WHERE e.id = :event_id AND e.deleted = 0
"""