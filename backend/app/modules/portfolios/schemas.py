import uuid
from datetime import date, datetime

from pydantic import BaseModel


class PortfolioSyncRequest(BaseModel):
    team_name: str


class PortfolioResponse(BaseModel):
    id: uuid.UUID
    jira_key: str
    summary: str
    status: str
    color: str
    start_date: date | None
    end_date: date | None
    team_name: str
    fetched_at: datetime

    model_config = {"from_attributes": True}


class PortfolioSyncResponse(BaseModel):
    portfolios: list[PortfolioResponse]
    synced_at: datetime


class JiraStatusResponse(BaseModel):
    configured: bool
    base_url: str
