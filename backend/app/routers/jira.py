from fastapi import APIRouter, Depends
from app.config import settings
from app.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/api/jira", tags=["jira"])

@router.get("/status")
def jira_status(user: User = Depends(get_current_user)):
    return {"configured": bool(settings.jira_bot_token), "base_url": settings.jira_base_url}
