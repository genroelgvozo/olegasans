from datetime import date

from pydantic import BaseModel


class CalendarDay(BaseModel):
    date: date
    type: int  # 0=workday, 1=holiday, 4=working-weekend (перенос)


class CalendarYearResponse(BaseModel):
    year: int
    days: list[CalendarDay]
    source: str  # "isdayoff" | "fallback"


class CalendarResponse(BaseModel):
    years: list[CalendarYearResponse]
