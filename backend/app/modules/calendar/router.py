from fastapi import APIRouter, Depends, Query

from app.core.errors import DomainError
from app.core.logging import get_logger
from app.modules.auth.deps import get_current_user
from app.modules.calendar.schemas import CalendarDay, CalendarResponse, CalendarYearResponse
from app.modules.calendar.service import decode_year, get_year_raw
from app.modules.users.models import User

router = APIRouter(prefix="/api/calendar", tags=["calendar"])
logger = get_logger(__name__)

MAX_YEARS = 5


@router.get("", response_model=CalendarResponse)
def get_calendar(
    years: list[int] = Query(..., description="Список годов: ?years=2025&years=2026"),
    _: User = Depends(get_current_user),
):
    if not years:
        raise DomainError("Empty years list")
    if len(years) > MAX_YEARS:
        raise DomainError(f"Max {MAX_YEARS} years per request")
    if any(y < 2010 or y > 2100 for y in years):
        raise DomainError("Year out of supported range")

    out: list[CalendarYearResponse] = []
    for year in dict.fromkeys(years):
        raw = get_year_raw(year)
        if raw is None:
            logger.info("calendar_fallback", year=year)
            out.append(CalendarYearResponse(year=year, days=[], source="fallback"))
            continue
        days = [CalendarDay(**d) for d in decode_year(year, raw)]
        out.append(CalendarYearResponse(year=year, days=days, source="isdayoff"))
    return CalendarResponse(years=out)
