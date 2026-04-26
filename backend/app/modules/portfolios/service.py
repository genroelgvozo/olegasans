import uuid
from datetime import datetime, timezone

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.errors import DomainError, IntegrationError
from app.core.logging import get_logger
from app.modules.portfolios.integrations import jira_client
from app.modules.portfolios.models import Portfolio

logger = get_logger(__name__)


def list_portfolios(db: Session, user_id: uuid.UUID) -> list[Portfolio]:
    stmt = select(Portfolio).where(Portfolio.user_id == user_id).order_by(Portfolio.jira_key)
    return list(db.execute(stmt).scalars())


def sync_portfolios(
    db: Session, user_id: uuid.UUID, team_name: str
) -> tuple[list[Portfolio], datetime]:
    """Атомарно подтягивает портфели из Jira: апсертит существующие, создаёт
    новые, удаляет те, что больше не возвращаются. Если что-то падает —
    `db.commit()` не вызывается и сессия откатывается при закрытии."""
    from app.core.config import settings  # late import to allow runtime override in tests

    if not settings.jira_bot_token:
        raise DomainError("Jira bot token not configured")

    try:
        issues = jira_client.fetch_portfolio_issues(team_name)
    except IntegrationError:
        raise
    except Exception as e:
        raise IntegrationError(f"Jira integration failure: {e}") from e
    now = datetime.now(timezone.utc)

    existing_stmt = select(Portfolio).where(Portfolio.user_id == user_id)
    existing = {p.jira_key: p for p in db.execute(existing_stmt).scalars()}
    fetched_keys: set[str] = set()

    for issue in issues:
        key = issue["jira_key"]
        fetched_keys.add(key)
        portfolio = existing.get(key)
        if portfolio is None:
            portfolio = Portfolio(user_id=user_id, jira_key=key)
            db.add(portfolio)
        portfolio.summary = issue["summary"]
        portfolio.status = issue["status"]
        portfolio.color = issue["color"]
        portfolio.start_date = issue["start_date"]
        portfolio.end_date = issue["end_date"]
        portfolio.team_name = team_name
        portfolio.fetched_at = now

    stale = [p for key, p in existing.items() if key not in fetched_keys]
    for portfolio in stale:
        db.delete(portfolio)

    db.commit()
    logger.info(
        "portfolios_synced",
        user_id=str(user_id),
        team=team_name,
        upserted=len(fetched_keys),
        deleted=len(stale),
    )

    return list_portfolios(db, user_id), now


def clear_portfolios(db: Session, user_id: uuid.UUID) -> None:
    db.execute(delete(Portfolio).where(Portfolio.user_id == user_id))
    db.commit()
