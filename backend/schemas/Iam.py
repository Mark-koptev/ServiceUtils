from datetime import datetime, date
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class ELoadDocumentsTypes(Enum):
    JSON = "json"
    EXCEL = "xlsx"


class SAuthInfo(BaseModel):
    cookies: str
    expire: int


class EVimis(Enum):
    PROF = "Профилактика"
    AKINEO = "АкиНео"
    ONKO = "Онкология"
    SSZ = "ССЗ"


class EOption:
    DEFAULT_IAM_TYPE = ["Амбулаторный", "Стационарный"]
    DEFAULT_IAM_NOSOLOGY = [
        "Профилактика",
        "АкиНео",
        "Онкология",
        "ССЗ",
    ]
    DEFAULT_IAM_YEAR = [datetime.today().year]
    DEFAULT_IAM_FROM_MONTH = 1
    DEFAULT_IAM_TO_MONTH = 12

    auth_url = "https://iam.gorzdrav.spb.ru/api/auth/login"
    auth_payload = {"username": "pd63.glv@zdrav.spb.ru", "password": "m9xrt"}

    vimis_headers = {
        "Accept": "application/json, text/plain, */*",
        "Accept-Encoding": "gzip, deflate, br, zstd",
        "Accept-Language": "ru,en;q=0.9",
        "Connection": "keep-alive",
        "Content-Type": "application/json;charset=UTF-8",
        "Cookie": "",
    }

    vimis_url = "https://iam.gorzdrav.spb.ru/api/lookup/ds_541/2"
    vimis_percent = "https://iam.gorzdrav.spb.ru/api/v3/koob/data"

    iam_vimis_payload_template = {
        "version": "2.0",
        "limit": -1,
        "offset": 0,
        "context": {
            "attachment_id": 2,
            "row": {
                "_year": [],
                "vimis": [],
                "name": ["=", "ГП 17"],
                "_month": [],
                "$measures": ["=", "sum_fact"],
            },
        },
    }

    iam_vimis_payload_event_ids = {
        "version": "2.0",
        "limit": -1,
        "offset": 0,
        "context": {
            "attachment_id": 2,
            "row": {
                "case_id_casemis": ["=", 1234],
                "name": ["=", "ГП 17"],
                "$measures": ["=", "sum_fact"],
            },
        },
    }

    iam_vimis_payload_percent = {
        "with": "luxmsbi.netrika_cashe_month_update_vimis",
        "columns": [
            "sum(fact_cum)*100/sum(plan_cum_0):percent_cum",
            "sum(plan_cum):sum_plan_cum",
            "sum(fact_cum):sum_fact_cum",
        ],
        "filters": {
            "name": ["=", "ГП №63"],
            "max_month_in_year": ["=", "1"],
            "vimis": ["=", "АкиНео"],
        },
        "limit": 128,
    }

    columns_vimis_json = [
        "MO",
        "year",
        "month",
        "event_id_IAMK",
        "date_from",
        "medical_history_number",
        "event_id_MIS",
        "VIMIS",
        "Diagnosis",
        "sms",
    ]

    columns_vimis = [
        "МО",
        "год",
        "месяц",
        "идентификатор случая в ИЭМК",
        "дата начала",
        "Номер истории болезни",
        "Идентификатор случая в МИС",
        "ВИМИС",
        "Диагноз",
        "sms",
    ]

    epicrisis_url = "https://iam.gorzdrav.spb.ru/api/lookup/ds_542/2"
    epicrisis_percent = "https://iam.gorzdrav.spb.ru/api/v3/koob/data?xAxis"

    iam_epicrisis_payload_percent = {
        "with": "luxmsbi.netrika_cashe_month_update_epicriz",
        "columns": [
            "_year",
            "_month",
            "sum(plan_cum):sum_plan_cum",
            "sum(fact_cum):sum_fact_cum",
            "sum(fact_cum)*100/sum(plan_cum):percent_cum",
        ],
        "filters": {"_year": ["!="]},
        "limit": 128,
        "sort": ["+_year", "+_month"],
    }

    iam_epicrisis_payload_template = {
        "version": "2.0",
        "limit": -1,
        "offset": 0,
        "context": {
            "attachment_id": 2,
            "row": {
                "_year": [],
                "_month": [],
                "name": [],
            },
        },
    }

    iam_epicrisis_payload_event_ids = {
        "version": "2.0",
        "limit": -1,
        "offset": 0,
        "context": {
            "attachment_id": 2,
            "row": {
                "id_casemis": ["=", 1234],  # placeholder
                "name": ["=", "ГП 17"],  # placeholder
            },
        },
    }


class ECaseType(str, Enum):
    AMBULATORY = "Амбулаторный"
    STATIONARY = "Стационарный"


class SVimisPayload(BaseModel):
    vimis: list[str] = Field(
        default=[
            EVimis.AKINEO.value,
            EVimis.ONKO.value,
            EVimis.PROF.value,
            EVimis.SSZ.value,
        ]
    )
    name: str = Field(default="ГП №63")
    begin_date: date = Field(default_factory=date.today)
    end_date: date = Field(default_factory=date.today)
    only_not_sended: bool = Field(default=False)


class SVimisResponse(BaseModel):
    name: str = Field(default="ГП №63", description="Название ЛПУ")
    year: int = Field(default=..., description="Год")
    month: int = Field(..., description="Месяц")
    iemk_id: int = Field(..., description="Идентификатор случая в ИЭМК")
    date: datetime = Field(..., description="Дата начала")
    history_number: int = Field(..., description="Номер истории болезни")
    mis_id: int = Field(..., description="Идентификатор случая в МИС (event_id)")
    vimis: str = Field(..., description="Нозология")
    diagnosis: str = Field(..., description="Диагноз")
    sms: str = Field(
        ..., description="количество документов выгруженных по случаю в ИЭМК"
    )


class SEpicrisisPayload(BaseModel):
    name: str = Field(..., description="Наименование ЛПУ", examples=["ГП №122"])
    begin_date: date = Field(
        default_factory=date.today, description="Дата начала периода"
    )
    end_date: date = Field(
        default_factory=date.today, description="Дата окончания периода"
    )
    case_type: ECaseType | None = Field(
        default=None, description="Тип случая (если не указан, вернутся все типы)"
    )


class SEpicrisisPercentInfo(BaseModel):
    name: str
    Амбулаторный: Optional[float] = None
    Стационарный: Optional[float] = None


class SEpicrisisResponse(BaseModel):
    name: str = Field(default="ГП №63", description="Название ЛПУ")
    year: Optional[int] = Field(None, description="Год")
    month: Optional[int] = Field(None, description="Месяц")
    iemk_id: Optional[str] = Field(None, description="Идентификатор случая в ИЭМК")
    case_type: Optional[str] = Field(None, description="Тип случая")
    open_date: Optional[date] = Field(None, description="Дата начала")
    close_date: Optional[date] = Field(None, description="Дата окончания")
    history_number: Optional[str] = Field(None, description="Номер истории болезни")
    mis_id: Optional[int] = Field(
        None, description="Идентификатор случая в МИС (event_id)"
    )
    regiz_docs: Optional[int] = Field(None, description="Эпикризов передано в РЕГИЗ")
    remd_docs: Optional[int] = Field(None, description="Эпикризов передано в РЭМД")
