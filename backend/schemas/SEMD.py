from datetime import datetime
from pydantic import BaseModel, Field
from typing import List, Optional, Union
from string import Template


class EOption:
    get_formed_semd_url = Template("/api/$lpu/vista3/semd")


class SCheckValidateResponse(BaseModel):
    type_name: str
    semd: str
    date: datetime
    person: str
    event_id: int
    action_id: int
    client_id: int
    person_id: int
    doc_oid: Optional[str] = None
    template_id: int


class SFormedSemdRequest(BaseModel):
    event_id: int
    action_id: Optional[Union[int, None]]
    client_id: int
    person_id: int
    doc_oid: str
    template_id: int


class SFormedSemdResponse(BaseModel):
    document: str
    err: str
    sql_query: str
    traceback: str
    valid: str
    dontShowErrorToUser: bool