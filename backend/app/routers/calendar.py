from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.calendar import CalendarDay, CalendarResponse, CalendarYearResponse
from app.services.calendar_service import decode_year, get_year_raw

router = APIRouter(prefix="/api/calendar", tags=["calendar"])

MAX_YEARS = 5


@router.get("", response_model=CalendarResponse)
def get_calendar(
    years: list[int] = Query(..., description="Список годов: ?years=2025&years=2026"),
    _: User = Depends(get_current_user),
):
    if not years:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty years list")
    if len(years) > MAX_YEARS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Max {MAX_YEARS} years per request",
        )
    if any(y < 2010 or y > 2100 for y in years):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Year out of supported range",
        )

    out: list[CalendarYearResponse] = []
    for year in dict.fromkeys(years):  # dedup, сохраняя порядок
        raw = get_year_raw(year)
        if raw is None:
            out.append(CalendarYearResponse(year=year, days=[], source="fallback"))
            continue
        days = [CalendarDay(**d) for d in decode_year(year, raw)]
        out.append(CalendarYearResponse(year=year, days=days, source="isdayoff"))
    return CalendarResponse(years=out)
