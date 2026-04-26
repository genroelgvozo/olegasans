import uuid
from datetime import datetime

from pydantic import BaseModel


class EmployeeCreate(BaseModel):
    name: str
    position: str | None = None
    color: str = "#1976d2"


class EmployeeUpdate(BaseModel):
    name: str | None = None
    position: str | None = None
    color: str | None = None


class EmployeeResponse(BaseModel):
    id: uuid.UUID
    name: str
    position: str | None
    color: str
    created_at: datetime

    model_config = {"from_attributes": True}
