import asyncio
import traceback
from datetime import datetime, timedelta, timezone
from aiohttp import ClientSession
import pandas as pd
from database import DatabaseFactory
from database.utils import IAM_MAPPING
from repositories.Iam import IamRepository
from .Redis import RedisCacheService, redis_cache
from core.logger import logger
from schemas.Iam import (
    ECaseType,
    SAuthInfo,
    EOption,
    SVimisPayload,
    SVimisResponse,
    SEpicrisisResponse,
    SEpicrisisPayload,
    SEpicrisisPercentInfo,
)


class IamService:
    def __init__(
        self,
        db: DatabaseFactory,
        redis_cache: RedisCacheService = redis_cache,
        repository: IamRepository = IamRepository(),
    ) -> None:
        self._cookie = None
        self.db = db
        self.redis_cache: RedisCacheService = redis_cache
        self.repository: IamRepository = repository

    async def init(self):
        await self._auth()
        self.repository._cookie = self._cookie

    def get_auth_info(self, headers: str) -> SAuthInfo:
        headers = headers.split("; ")
        expire_date: str = headers[1].split("=")[1]
        expires_datetime: datetime = datetime.strptime(
            expire_date, "%a, %d %b %Y %H:%M:%S %Z"
        ).replace(tzinfo=timezone.utc)
        now: datetime = datetime.now(timezone.utc)
        delta: timedelta = expires_datetime - now
        return SAuthInfo(cookies=headers[0], expire=int(delta.total_seconds()))

    async def _auth(self):
        if await redis_cache.exists("iam_cookie"):
            self._cookie = await redis_cache.get("iam_cookie")
            logger.debug(f"Нашли в кэше {self._cookie}")
            return
        async with ClientSession() as session:
            async with session.post(
                EOption.auth_url,
                data=EOption.auth_payload,
            ) as response:
                headers: str = response.headers.get("set-cookie", "")
                auth_info: SAuthInfo = self.get_auth_info(headers)
                await redis_cache.set(
                    "iam_cookie", auth_info.cookies, ttl=auth_info.expire
                )
                self._cookie = auth_info.cookies
        return

    async def get_vimis(self, vimis_payload: SVimisPayload) -> list[SVimisResponse]:
        result_data = await self.repository.get_vimis(vimis_payload=vimis_payload)
        return [
            SVimisResponse(
                name=record[0],
                year=record[1],
                month=record[2],
                iemk_id=record[3],
                date=record[4],
                history_number=record[5],
                mis_id=record[6],
                vimis=record[7],
                diagnosis=record[8],
                sms=record[9],
            )
            for record in result_data
            if "." not in record[6] and "-" not in record[6]
        ]

    async def get_vimis_by_event_ids(self, event_ids: list[int], name: str):
        result_data = await self.repository.get_vimis_by_events_ids(
            event_ids=event_ids, name=name
        )
        return [
            SVimisResponse(
                name=record[0],
                year=record[1],
                month=record[2],
                iemk_id=record[3],
                date=record[4],
                history_number=record[5],
                mis_id=record[6],
                vimis=record[7],
                diagnosis=record[8],
                sms=record[9],
            )
            for record in result_data
        ]

    async def get_percent_vimis(self, name):
        return await self.repository.get_percent_vimis(name)

    async def get_all_percent_info(self):
        main_session_maker = self.db.get_session_maker("main")
        async with main_session_maker() as session:
            iam_names = await self.db.get_many(
                session=session,
                query="select distinct iam_name from IEMK_Info where iam_name is not null",
            )
        if not iam_names:
            return []
        iam_names = [name["iam_name"] for name in iam_names]
        tasks = [self.get_percent_vimis(name) for name in iam_names]
        percents = await asyncio.gather(*tasks)
        if percents is None:
            return []
        results_percents = []
        for iam_name, result in zip(iam_names, percents):
            result["name"] = iam_name
            results_percents.append(result)
        return results_percents

    async def get_vimis_docs_info(self, vimis_payload: SVimisPayload):
        vimis_info = await self.repository.get_vimis(vimis_payload=vimis_payload)
        iam_info = pd.DataFrame(
            vimis_info, columns=list(SVimisResponse.model_fields.keys())
        )
        event_list = iam_info["mis_id"].astype(int).unique().tolist()
        db_name = IAM_MAPPING.get(vimis_payload.name, "dp63")
        session_maker = self.db.get_session_maker(db_name)
        async with session_maker() as session:
            mdl_docs_info = await self.repository.get_vimis_docs_info(
                session=session, event_list=event_list
            )
        if mdl_docs_info is None:
            return None
        iam_info["mis_id"] = iam_info["mis_id"].astype(int)
        result_info = pd.merge(
            iam_info, mdl_docs_info, left_on="mis_id", right_on="event_id"
        )
        return result_info.to_dict(orient="records")

    async def _get_lpu_epicrisis_percent_data(self, name: str) -> dict:
        """Асинхронно получает данные по амбулаторным и стационарным случаям для одного ЛПУ"""
        amb_task = self.repository.get_single_epicrisis_percent(
            name, ECaseType.AMBULATORY
        )
        sta_task = self.repository.get_single_epicrisis_percent(
            name, ECaseType.STATIONARY
        )

        amb_percent, sta_percent = await asyncio.gather(amb_task, sta_task)

        return {
            "name": name,
            ECaseType.AMBULATORY.value: amb_percent,
            ECaseType.STATIONARY.value: sta_percent,
        }

    async def get_epicrisis_percent_info(self, name: str | None = None) -> list[dict]:
        """
        Получает сводную статистику по эпикризам
        Если имя ЛПУ не указано, возвращает для всех ЛПУ
        Если указано, то только для него
        """

        if name:
            result = await self._get_lpu_epicrisis_percent_data(name)
            return [result]

        main_session_maker = self.db.get_session_maker("main")
        async with main_session_maker() as session:
            iam_names_records = await self.db.get_many(
                session=session,
                query="select distinct iam_name from IEMK_Info where iam_name is not null order by iam_name",
            )

        if not iam_names_records:
            return []

        iam_names = [record["iam_name"] for record in iam_names_records]

        # Создаем задачи для каждого ЛПУ
        tasks = [
            self._get_lpu_epicrisis_percent_data(lpu_name) for lpu_name in iam_names
        ]

        # Выполняем все асинхронно
        results = await asyncio.gather(*tasks)

        return [res for res in results if res]  # Возвращаем список словарей

    async def get_epicrisis_list(
        self, epicrisis_payload: SEpicrisisPayload
    ) -> list[SEpicrisisResponse]:
        """
        Получает список эпикризов за полные месяцы, а затем фильтрует по точному диапазону дат
        """
        raw_data = await self.repository.get_epicrisis_list(epicrisis_payload)
        if not raw_data:
            return []

        epicrisis_df = self._create_epicrisis_dataframe(raw_data)

        begin = pd.to_datetime(epicrisis_payload.begin_date)
        end = pd.to_datetime(epicrisis_payload.end_date)

        filtered_df = epicrisis_df[
            (epicrisis_df["close_date"] >= begin) & (epicrisis_df["close_date"] <= end)
        ]

        return self._convert_df_to_epicrisis_responses(filtered_df)

    async def get_epicrisis_docs_info(
        self, epicrisis_payload: SEpicrisisPayload
    ) -> list[dict]:
        """
        Получает данные по эпикризам, фильтрует по дате и обогащает информацией из БД
        """
        raw_data = await self.repository.get_epicrisis_list(epicrisis_payload)
        if not raw_data:
            return []

        epicrisis_df = self._create_epicrisis_dataframe(raw_data)

        begin = pd.to_datetime(epicrisis_payload.begin_date)
        end = pd.to_datetime(epicrisis_payload.end_date)

        filtered_df = epicrisis_df[
            (epicrisis_df["close_date"] >= begin) & (epicrisis_df["close_date"] <= end)
        ].copy()

        if filtered_df.empty:
            return []

        filtered_df["mis_id"] = (
            pd.to_numeric(filtered_df["mis_id"], errors="coerce").fillna(0).astype(int)
        )
        event_list = filtered_df[filtered_df["mis_id"] > 0]["mis_id"].unique().tolist()

        db_name = IAM_MAPPING.get(epicrisis_payload.name)
        if not db_name:
            logger.warning(
                f"Не найдено сопоставление БД для ЛПУ: {epicrisis_payload.name}"
            )
            filtered_df["docs_info"] = [[] for _ in range(len(filtered_df))]
            return filtered_df.to_dict(orient="records")

        session_maker = self.db.get_session_maker(db_name)
        async with session_maker() as session:
            docs_info_df = await self.repository.get_epicrisis_docs_info(
                session=session, event_list=event_list
            )

        if docs_info_df is not None and not docs_info_df.empty:
            result_df = pd.merge(
                filtered_df,
                docs_info_df.drop(columns=["type_name", "set_date", "exec_date"]),
                left_on="mis_id",
                right_on="event_id",
                how="left",
            ).drop(columns=["event_id"], errors="ignore")
            result_df["docs_info"] = result_df["docs_info"].apply(
                lambda x: x if isinstance(x, list) else []
            )
        else:
            filtered_df["docs_info"] = [[] for _ in range(len(filtered_df))]
            result_df = filtered_df

        return result_df.to_dict(orient="records")

    def _create_epicrisis_dataframe(self, raw_data: list) -> pd.DataFrame:
        """Создает и подготавливает DataFrame из сырых данных эпикризов"""
        df = pd.DataFrame(
            raw_data,
            columns=[
                "year",
                "month",
                "name",
                "iemk_id",
                "case_type",
                "open_date",
                "close_date",
                "history_number",
                "mis_id",
                "regiz_docs",
                "remd_docs",
            ],
        )
        df["open_date"] = pd.to_datetime(df["open_date"], errors="coerce")
        df["close_date"] = pd.to_datetime(df["close_date"], errors="coerce")
        df.dropna(subset=["close_date"], inplace=True)
        return df

    def _convert_df_to_epicrisis_responses(
        self, df: pd.DataFrame
    ) -> list[SEpicrisisResponse]:
        """Конвертирует DataFrame в список Pydantic моделей"""
        response_objects = []
        for record in df.to_dict(orient="records"):
            try:
                response_objects.append(SEpicrisisResponse.model_validate(record))
            except Exception as e:
                logger.error(
                    f"Ошибка валидации Pydantic для записи эпикриза: {record}. Ошибка: {e}"
                )
                continue
        return response_objects

    async def _query_lpu_db(self, db_name: str, query: str):
        """Выполняет запрос к одной БД ЛПУ"""
        logger.info(f"[{db_name}] Начинаем выполнение запроса...")
        session_maker = self.db.get_session_maker(db_name)
        try:
            async with session_maker() as session:
                result = await self.db.get_many(session=session, query=query)
                if result is not None:
                    logger.info(
                        f"[{db_name}] Запрос успешно выполнен. Получено строк: {len(result)}"
                    )
                else:
                    logger.warning(f"[{db_name}] Запрос выполнен, но результат None.")
                return result
        except Exception as e:
            logger.error(f"[{db_name}] Не удалось выполнить запрос: {e}")
            logger.error(traceback.format_exc())
            return None

    async def run_query_on_all_lpu(self, query: str) -> dict:
        """Выполняет запрос одновременно ко всем БД ЛПУ"""
        logger.info(f"Запускаем массовый запрос ко всем ЛПУ: '{query}'")
        lpu_db_names = [name for name in self.db.connections.keys() if name != "main"]
        logger.info(f"Целевые базы данных: {lpu_db_names}")
        tasks = [self._query_lpu_db(db_name, query) for db_name in lpu_db_names]
        results = await asyncio.gather(*tasks)
        results_dict = dict(zip(lpu_db_names, results))
        logger.info("Массовый запрос завершен")
        return results_dict

    async def run_query_on_one_lpu(self, db_name: str, query: str):
        """Выполняет запрос к одной БД ЛПУ"""
        return await self._query_lpu_db(db_name, query)
