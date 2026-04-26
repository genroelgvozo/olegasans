from jira import JIRA

from app.core.config import settings
from app.core.errors import IntegrationError
from app.core.logging import get_logger

logger = get_logger(__name__)

PORTFOLIO_COLORS = [
    "#4caf50", "#2196f3", "#ff9800", "#9c27b0", "#f44336",
    "#00bcd4", "#795548", "#607d8b", "#e91e63", "#3f51b5",
]

_PAGE_SIZE = 100
_FIELDS = "key,summary,status,duedate,customfield_10015,created"


def get_jira_client() -> JIRA:
    return JIRA(server=settings.jira_base_url, token_auth=settings.jira_bot_token)


def _last_status_change_date(issue) -> str | None:
    changelog = getattr(issue, "changelog", None)
    if not changelog:
        return None
    for history in reversed(changelog.histories):
        for item in history.items:
            if item.field == "status":
                return history.created[:10]
    return None


def fetch_portfolio_issues(team_name: str) -> list[dict]:
    safe_team_name = team_name.replace("\\", "\\\\").replace('"', '\\"')
    jql = (
        "project = PORTFOLIO "
        'AND status in ("Development: In progress", "Decomposition: In Progress", "Decomposition: Done") '
        f'AND "Delivery Team" in ("{safe_team_name}")'
    )
    jira = get_jira_client()

    all_issues: list = []
    start_at = 0
    while True:
        try:
            page = jira.search_issues(
                jql,
                startAt=start_at,
                maxResults=_PAGE_SIZE,
                fields=_FIELDS,
                expand="changelog",
            )
        except Exception as e:
            logger.warning("jira_fetch_failed", team=team_name, start_at=start_at, error=str(e))
            raise IntegrationError(f"Jira API error: {e}") from e
        all_issues.extend(page)
        if len(page) < _PAGE_SIZE:
            break
        start_at += _PAGE_SIZE

    logger.info("jira_fetch_succeeded", team=team_name, count=len(all_issues))

    result = []
    for i, issue in enumerate(all_issues):
        fields = issue.fields
        start_date = getattr(fields, "customfield_10015", None)
        if not start_date:
            start_date = _last_status_change_date(issue)
        if not start_date:
            start_date = fields.created[:10] if fields.created else None
        result.append({
            "jira_key": issue.key,
            "summary": fields.summary,
            "status": str(fields.status),
            "start_date": start_date,
            "end_date": getattr(fields, "duedate", None),
            "color": PORTFOLIO_COLORS[i % len(PORTFOLIO_COLORS)],
        })
    return result
