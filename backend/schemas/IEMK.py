from pydantic import BaseModel
from typing import Optional


class SDoctorPortalResponse(BaseModel):
    status: str
    error_message: Optional[str] = None
    log: Optional[str] = None
    url: Optional[str] = ""