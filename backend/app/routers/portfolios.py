import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.portfolio import Portfolio
from app.models.user import User
from app.schemas.portfolio import PortfolioSyncRequest, PortfolioResponse, PortfolioSyncResponse
from app.services.jira_service import fetch_portfolio_issues
from app.config import settings

router = APIRouter(prefix="/api/portfolios", tags=["portfolios"])


@router.get("", response_model=list[PortfolioResponse])
def list_portfolios(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Portfolio).filter(Portfolio.user_id == user.id).order_by(Portfolio.jira_key).all()


@router.post("/sync", response_model=PortfolioSyncResponse)
def sync_portfolios(body: PortfolioSyncRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not settings.jira_bot_token:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Jira bot token not configured")

    try:
        issues = fetch_portfolio_issues(body.team_name)
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=f"Jira sync failed: {e}")
    now = datetime.now(timezone.utc)

    # Get existing portfolios for this user
    existing = {p.jira_key: p for p in db.query(Portfolio).filter(Portfolio.user_id == user.id).all()}
    fetched_keys = set()

    for issue_data in issues:
        key = issue_data["jira_key"]
        fetched_keys.add(key)
        if key in existing:
            # Update existing
            p = existing[key]
            p.summary = issue_data["summary"]
            p.status = issue_data["status"]
            p.color = issue_data["color"]
            p.start_date = issue_data["start_date"]
            p.end_date = issue_data["end_date"]
            p.team_name = body.team_name
            p.fetched_at = now
        else:
            # Create new
            p = Portfolio(
                jira_key=key,
                summary=issue_data["summary"],
                status=issue_data["status"],
                color=issue_data["color"],
                start_date=issue_data["start_date"],
                end_date=issue_data["end_date"],
                team_name=body.team_name,
                user_id=user.id,
                fetched_at=now,
            )
            db.add(p)

    # Remove portfolios no longer in Jira
    for key, p in existing.items():
        if key not in fetched_keys:
            db.delete(p)

    db.commit()

    portfolios = db.query(Portfolio).filter(Portfolio.user_id == user.id).order_by(Portfolio.jira_key).all()
    return PortfolioSyncResponse(portfolios=portfolios, synced_at=now)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_portfolios(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(Portfolio).filter(Portfolio.user_id == user.id).delete()
    db.commit()
