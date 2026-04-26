import uuid
from datetime import date, datetime

from pydantic import BaseModel, model_validator

from app.modules.tags.schemas import TagResponse


class PortfolioBrief(BaseModel):
    id: uuid.UUID
    jira_key: str
    summary: str
    color: str

    model_config = {"from_attributes": True}


class TaskCreate(BaseModel):
    title: str
    employee_id: uuid.UUID
    start_date: date
    end_date: date
    tag_ids: list[uuid.UUID] = []
    portfolio_id: uuid.UUID | None = None

    @model_validator(mode="after")
    def check_dates(self):
        if self.start_date > self.end_date:
            raise ValueError("start_date must be <= end_date")
        return self


class TaskUpdate(BaseModel):
    title: str | None = None
    employee_id: uuid.UUID | None = None
    start_date: date | None = None
    end_date: date | None = None
    tag_ids: list[uuid.UUID] | None = None
    portfolio_id: uuid.UUID | None = None

    @model_validator(mode="after")
    def check_dates(self):
        if self.start_date is not None and self.end_date is not None:
            if self.start_date > self.end_date:
                raise ValueError("start_date must be <= end_date")
        return self


class TaskMove(BaseModel):
    employee_id: uuid.UUID | None = None
    start_date: date | None = None
    end_date: date | None = None


class TaskResponse(BaseModel):
    id: uuid.UUID
    title: str
    employee_id: uuid.UUID
    start_date: date
    end_date: date
    tags: list[TagResponse]
    portfolio: PortfolioBrief | None = None
    created_at: datetime

    model_config = {"from_attributes": True}
