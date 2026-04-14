from jira import JIRA

from app.config import settings

PORTFOLIO_COLORS = [
    "#4caf50", "#2196f3", "#ff9800", "#9c27b0", "#f44336",
    "#00bcd4", "#795548", "#607d8b", "#e91e63", "#3f51b5",
]


def get_jira_client() -> JIRA:
    return JIRA(server=settings.jira_base_url, token_auth=settings.jira_bot_token)


def _get_last_status_change_date(issue) -> str | None:
    """Extract the date of the most recent status transition from changelog."""
    changelog = getattr(issue, "changelog", None)
    if not changelog:
        return None
    for history in reversed(changelog.histories):
        for item in history.items:
            if item.field == "status":
                return history.created[:10]  # "2026-03-15T10:30:00.000+0000" -> "2026-03-15"
    return None


def fetch_portfolio_issues(team_name: str) -> list[dict]:
    safe_team_name = team_name.replace("\\", "\\\\").replace('"', '\\"')
    jira = get_jira_client()
    jql = (
        'project = PORTFOLIO '
        'AND status in ("Development: In progress", "Decomposition: In Progress", "Decomposition: Done") '
        f'AND "Delivery Team" in ("{safe_team_name}")'
    )
    try:
        issues = jira.search_issues(
            jql, maxResults=100,
            fields="key,summary,status,duedate,customfield_10015,created",
            expand="changelog",
        )
    except Exception as e:
        raise RuntimeError(f"Jira API error: {e}") from e
    result = []
    for i, issue in enumerate(issues):
        fields = issue.fields
        start_date = getattr(fields, "customfield_10015", None)
        if not start_date:
            start_date = _get_last_status_change_date(issue)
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
