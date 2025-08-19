import asyncio
from copy import deepcopy
import itertools
import json
from typing import Any
from aiohttp import ClientSession
import pandas as pd
from sqlalchemy.ext.asyncio import AsyncSession
from services.Redis import cache_result
from schemas.Iam import ECaseType, EOption, EVimis, SEpicrisisPayload, SVimisPayload
from database import db
from core.logger import logger


class IamRepository:
    def __init__(self, cookie: str | None = None):
        self._cookie = cookie

    def get_headers(self):
        return {**EOption.vimis_headers, "Cookie": self._cookie}

    def get_vimis_payloads(self, vimis_payload: SVimisPayload) -> list:
        payloads = []
        date_range = pd.date_range(
            start=pd.to_datetime(vimis_payload.begin_date).replace(day=1),
            end=pd.to_datetime(vimis_payload.end_date),
            freq="MS",
        )

        # Добавляем последний месяц, если end_date не попадает в диапазон
        if date_range[-1].month != pd.to_datetime(vimis_payload.end_date).month:
            date_range = date_range.append(
                pd.DatetimeIndex(
                    [pd.to_datetime(vimis_payload.end_date).replace(day=1)]
                )
            )
        year_months = [(d.year, d.month) for d in date_range]
        combinations = list(itertools.product(year_months, vimis_payload.vimis))

        for (year, month), vimis in combinations:
            payload = deepcopy(EOption.iam_vimis_payload_template)
            row = payload["context"]["row"]
            row["_month"] = ["=", month]
            row["_year"] = ["=", str(year)]
            row["vimis"] = ["=", vimis]
            row["name"] = ["=", vimis_payload.name]

            payloads.append(payload)

        return payloads

    @cache_result(prefix_key="iam_payload:", kwargs_names_to_keys=["payload"], ttl=3600)
    async def get_single_vimis_data(
        self, headers: dict[str, Any], payload: dict[str, Any]
    ) -> list:
        logger.debug(payload)
        try:
            async with ClientSession() as session:
                async with session.post(
                    url=EOption.vimis_url,
                    headers=headers,
                    data=json.dumps(payload),
                ) as response:
                    result = await response.text("utf-8")

                    result = json.loads(result)
                    logger.debug(result)
                    if not result:
                        return []

                    return [
                        row
                        for row in result["rows"]
                        if "." not in row[6] and "-" not in row[6]
                    ]
        except Exception as e:
            logger.error(e)
            return []

    async def get_vimis(self, vimis_payload: SVimisPayload) -> list:
        request_headers = self.get_headers()

        query_payloads = self.get_vimis_payloads(vimis_payload=vimis_payload)
        result_data = []

        for payload in query_payloads:
            vimis_data: list = await self.get_single_vimis_data(
                headers=request_headers, payload=payload
            )
            result_data.extend(vimis_data)

        if vimis_payload.only_not_sended:
            result_data = [record for record in result_data if int(record[9]) == 0]

        return result_data

    async def get_vimis_by_event_id(self, event_id, name) -> list:
        request_headers = self.get_headers()

        payload = deepcopy(EOption.iam_vimis_payload_event_ids)
        payload["context"]["row"]["case_id_casemis"][1] = event_id
        payload["context"]["row"]["name"][1] = name

        vimis_data = await self.get_single_vimis_data(
            headers=request_headers, payload=payload
        )

        return vimis_data

    async def get_vimis_by_events_ids(self, event_ids: list[int], name: str):
        tasks = [self.get_vimis_by_event_id(event_id, name) for event_id in event_ids]
        result_data = await asyncio.gather(*tasks, return_exceptions=True)
        result = []

        for res in result_data:
            logger.warning(str(res))
            if res:
                result.extend(res)
            else:
                logger.error(str(res))
        return result

    @cache_result(
        prefix_key="percent_by_vimis:",
        kwargs_names_to_keys=["payload", "vimis"],
        ttl=3600,
    )
    async def get_percent_by_vimis(self, payload, vimis: EVimis):
        payload["filters"]["vimis"][1] = vimis.value
        headers = self.get_headers()

        async with ClientSession() as session:
            async with session.post(
                url=EOption.vimis_percent,
                headers=headers,
                data=json.dumps(payload),
            ) as response:
                result = await response.text("utf-8")
                result = json.loads(result)

                if not result:
                    return 0
                result[0]["percent_cum"] = (
                    round(result[0]["percent_cum"], 2)
                    if result[0]["percent_cum"]
                    else 0
                )
                result[0]["sum_plan_cum"] = (
                    int(result[0]["sum_plan_cum"]) if result[0]["sum_plan_cum"] else 0
                )
                result[0]["sum_fact_cum"] = (
                    int(result[0]["sum_fact_cum"]) if result[0]["sum_fact_cum"] else 0
                )
                return result[0]["percent_cum"]

    async def get_percent_vimis(self, name: str, vimis: EVimis = None):
        payload = deepcopy(EOption.iam_vimis_payload_percent)
        if vimis is not None:
            payload["filters"]["vimis"][1] = vimis.value
            return await self.get_percent_by_vimis(payload=payload, vimis=vimis)
        payload["filters"]["name"][1] = name
        tasks = {
            vimis.name: self.get_percent_by_vimis(payload=payload, vimis=vimis)
            for vimis in EVimis
        }
        results = await asyncio.gather(*tasks.values())

        # Собираем результаты в словарь
        results_percents = dict(zip(tasks.keys(), results))

        return results_percents

    async def get_vimis_docs_info(self, session: AsyncSession, event_list: list[int]):
        """Получает информацию о документах из БД, используя переданную сессию."""
        docs_stat = await db.get_many(
            session=session,
            query=GET_VIMIS_DOCS_INFO,
            params={"event_list": event_list},
        )

        if not docs_stat:
            return None

        df = pd.DataFrame(docs_stat)
        grouped = (
            df.groupby(["event_id", "type_name", "set_date", "exec_date"])
            .apply(
                lambda x: [
                    {
                        "doc_oid": row["doc_oid"],
                        "mdl_id": row["mdl_id"],
                        "action_id": row["action_id"],
                        "status_mdl": row["mis_status"],
                        "status_remd": row["remd_status"],
                        "error": row["error"],
                        "send_date": row["send_date"],
                    }
                    for _, row in x.iterrows()
                    if row["doc_oid"]
                ],
                include_groups=False,
            )
            .reset_index(name="docs")
        )

        return grouped

    def get_epicrisis_payloads(self, epicrisis_payload: SEpicrisisPayload) -> list:
        """
        Создает список payload'ов для запросов к API эпикризов
        по одному на каждый месяц в указанном диапазоне дат
        """
        payloads = []
        date_range = pd.date_range(
            start=pd.to_datetime(epicrisis_payload.begin_date).replace(day=1),
            end=pd.to_datetime(epicrisis_payload.end_date),
            freq="MS",
        )

        if date_range.empty or (
            date_range[-1].month != pd.to_datetime(epicrisis_payload.end_date).month
        ):
            date_range = date_range.append(
                pd.DatetimeIndex(
                    [pd.to_datetime(epicrisis_payload.end_date).replace(day=1)]
                )
            )

        for d in date_range:
            payload = deepcopy(EOption.iam_epicrisis_payload_template)
            row = payload["context"]["row"]
            row["name"] = ["=", epicrisis_payload.name]
            row["_year"] = ["=", str(d.year)]
            row["_month"] = ["=", d.month]
            if epicrisis_payload.case_type:
                row["_type"] = ["=", epicrisis_payload.case_type.value]

            payloads.append(payload)

        return payloads

    async def get_epicrisis_list(self, epicrisis_payload: SEpicrisisPayload) -> list:
        """
        Получает список эпикризов по фильтрам, используя генератор пейлоадов.
        """
        request_headers = self.get_headers()
        # Генерируем пейлоады для каждого месяца
        query_payloads = self.get_epicrisis_payloads(epicrisis_payload)

        result_data = []
        # NOTE: Выполняем запросы последовательно (можно попробовать параллельно через gather)
        for payload in query_payloads:
            epicrisis_data = await self.get_single_epicrisis_data(
                headers=request_headers, payload=payload
            )
            result_data.extend(epicrisis_data)

        return result_data

    @cache_result(
        prefix_key="iam_epicrisis:", kwargs_names_to_keys=["payload"], ttl=3600
    )
    async def get_single_epicrisis_data(
        self, headers: dict[str, Any], payload: dict[str, Any]
    ) -> list:
        """Получает данные по одному запросу для эпикризов"""

        try:
            async with ClientSession() as session:
                async with session.post(
                    url=EOption.epicrisis_url,
                    headers=headers,
                    data=json.dumps(payload),
                ) as response:
                    result = await response.json()
                    if not result or "rows" not in result:
                        return []
                    return result["rows"]
        except Exception as e:
            logger.error(f"Error fetching epicrisis data: {e}")
            return []

    async def get_single_epicrisis_percent(
        self, name: str, case_type: ECaseType
    ) -> float | None:
        """Получает процент выполнения плана по эпикризам для одного ЛПУ и одного типа случая"""
        payload = {
            "with": "luxmsbi.netrika_cashe_month_update_epicriz",
            "columns": ["sum(fact_cum)*100/sum(plan_cum):percent_cum"],
            "filters": {
                "name": ["=", name],
                "_type": ["=", case_type.value],
                "max_month_in_year": ["=", "1"],  # Получаем итоговое значение за год
            },
        }
        headers = self.get_headers()
        try:
            async with ClientSession() as session:
                async with session.post(
                    url=EOption.epicrisis_percent,  # URL для процентов
                    headers=headers,
                    data=json.dumps(payload),
                ) as response:
                    response.raise_for_status()
                    data = await response.json()
                    if (
                        data
                        and "percent_cum" in data[0]
                        and data[0]["percent_cum"] is not None
                    ):
                        return round(data[0]["percent_cum"], 2)
                    return None
        except Exception as e:
            logger.error(
                f"Ошибка при получении процентов эпикризов для {name} ({case_type.value}): {e}"
            )
            return None

    async def get_epicrisis_docs_info(
        self, session: AsyncSession, event_list: list[int]
    ):
        """Получает информацию об эпикризах из БД"""

        if not event_list:
            return None

        docs_stat = await db.get_many(
            session=session,
            query=GET_EPICRISIS_DOCS_INFO,
            params={"event_list": event_list},
        )

        if not docs_stat:
            return None

        df = pd.DataFrame(docs_stat)

        grouped = (
            df.groupby(["event_id", "type_name", "set_date", "exec_date"])
            .apply(
                lambda x: [
                    {
                        "doc_oid": row["doc_oid"],
                        "mdl_id": row["mdl_id"],
                        "action_id": row["action_id"],
                        "status_mdl": row["mis_status"],
                        "status_remd": row["remd_status"],
                        "error": row["error"],
                        "send_date": row["send_date"],
                    }
                    for _, row in x.iterrows()
                    if row["doc_oid"]
                ],
                include_groups=False,
            )
            .reset_index(name="docs_info")
        )

        return grouped


GET_VIMIS_DOCS_INFO = """
select e.id                     as event_id,
       et.name                  as type_name,
       date(e.setDate)          as set_date,
       date(e.execDate)         as exec_date,
       log.doc_oid              as doc_oid,
       log.id                   as mdl_id,
       ifnull(log.action_id, 0) as action_id,
       log.sendStatus           as mis_status,
       log.remdStatus           as remd_status,
       date(log.sendDate)       as send_date,
       error_message            as error
from Event e
         inner join EventType et on e.eventType_id = et.id
         left join MedDocumentLog log on log.event_id = e.id and log.doc_oid regexp 'SMSV'
where e.id in :event_list
"""

GET_EPICRISIS_DOCS_INFO = """
SELECT
    e.id AS event_id,
    et.name AS type_name,
    DATE(e.setDate) AS set_date,
    DATE(e.execDate) AS exec_date,
    log.doc_oid AS doc_oid,
    log.id AS mdl_id,
    IFNULL(log.action_id, 0) AS action_id,
    log.sendStatus AS mis_status,
    log.remdStatus AS remd_status,
    DATE(log.sendDate) AS send_date,
    error_message AS error
FROM Event e
INNER JOIN EventType et ON e.eventType_id = et.id
LEFT JOIN MedDocumentLog log ON log.event_id = e.id AND log.doc_oid IN (41, 147, 235, 44, 89, 42, 200, 133, 233, 92, 236, 234, 225, 228, 129, 134, 198)
WHERE e.id IN :event_list
"""
