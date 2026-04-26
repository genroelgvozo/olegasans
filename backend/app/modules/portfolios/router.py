from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.modules.auth.deps import get_current_user
from app.modules.portfolios import service
from app.modules.portfolios.schemas import (
    JiraStatusResponse,
    PortfolioResponse,
    PortfolioSyncRequest,
    PortfolioSyncResponse,
)
from app.modules.users.models import User

router = APIRouter(prefix="/api/portfolios", tags=["portfolios"])
jira_router = APIRouter(prefix="/api/jira", tags=["jira"])


@router.get("", response_model=list[PortfolioResponse])
def list_portfolios(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return service.list_portfolios(db, user.id)


@router.post("/sync", response_model=PortfolioSyncResponse)
def sync_portfolios(
    body: PortfolioSyncRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    portfolios, synced_at = service.sync_portfolios(db, user.id, body.team_name)
    return PortfolioSyncResponse(portfolios=portfolios, synced_at=synced_at)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_portfolios(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    service.clear_portfolios(db, user.id)


@jira_router.get("/status", response_model=JiraStatusResponse)
def jira_status(_: User = Depends(get_current_user)):
    return JiraStatusResponse(
        configured=bool(settings.jira_bot_token),
        base_url=settings.jira_base_url,
    )
