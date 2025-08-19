from sqlalchemy.ext.asyncio import AsyncSession
from database import db
from core.logger import logger


class SEMDRepository:
    async def get_semd_data_for_events(
        self, session: AsyncSession, event_ids: list[int]
    ) -> list[dict]:
        """
        Выполняет запрос к БД для получения данных по списку event_id.
        """
        if not event_ids:
            return []

        logger.info(f"Выполняем запрос для event_ids: {event_ids}")
        data = await db.get_many(
            session=session,
            query=GET_REQUEST_DATA,
            params={"event_ids": tuple(event_ids)},
        )
        return data


GET_REQUEST_DATA = """
SELECT
    at2.name as type_name,
	ri.name AS semd,
	date(a.begDate) AS date,
	CONCAT_WS(' ', p.lastName, p.firstName, p.patrName) AS person,
    e.id AS event_id,
    e.client_id AS client_id,
    a.id  AS action_id, 
    a.person_id AS person_id,
    ri.EGISZ_code AS doc_oid,
    rpt.id AS template_id
FROM
    Event e
LEFT JOIN Action AS a ON a.event_id = e.id AND a.deleted = 0
INNER JOIN ActionType at2 ON at2.id = a.actionType_id and at2.deleted = 0
INNER JOIN rbPrintTemplate rpt ON at2.context = rpt.context and rpt.deleted=0
INNER JOIN rbIEMKDocument ri ON ri.id = rpt.documentType_id
INNER JOIN Person p ON a.person_id = p.id and p.deleted=0
WHERE e.deleted=0 and  e.id IN :event_ids
UNION   
SELECT
	et.name, 
    ri.name AS semd,
    DATE(e.setDate) AS date,
    p.lastName AS person,
    e.id AS event_id,
    e.client_id AS client_id,
    0 AS action_id, 
    e.execPerson_id AS person_id,
    ri.EGISZ_code AS doc_oid,
    rpt.id AS template_id
FROM
    Event e
INNER JOIN EventType et ON e.eventType_id = et.id and et.deleted = 0
INNER JOIN rbPrintTemplate rpt ON et.context = rpt.context and rpt.deleted=0
INNER JOIN rbIEMKDocument ri ON ri.id = rpt.documentType_id
INNER JOIN Person p ON e.execPerson_id = p.id and p.deleted=0
WHERE e.deleted=0 and e.id IN :event_ids
"""
