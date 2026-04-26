import threading
import time
from datetime import date, timedelta

from app.core.logging import get_logger
from app.modules.calendar.integrations.isdayoff_client import fetch_year_raw

logger = get_logger(__name__)

_cache: dict[int, tuple[str, float]] = {}
_lock = threading.Lock()
_CURRENT_YEAR_TTL = 24 * 3600


def get_year_raw(year: int) -> str | None:
    """In-memory cached fetch. Возвращает None при ошибке (caller отдаёт
    fallback клиенту). Кеш для прошлых/будущих лет — бессрочный, для
    текущего года TTL 24 часа."""
    now = time.time()
    cur_year = date.today().year
    with _lock:
        cached = _cache.get(year)
        if cached:
            raw, fetched_at = cached
            if year != cur_year or now - fetched_at < _CURRENT_YEAR_TTL:
                return raw
    try:
        raw = fetch_year_raw(year)
    except Exception as e:
        logger.warning("calendar_fetch_failed", year=year, error=str(e))
        return None
    with _lock:
        _cache[year] = (raw, now)
    return raw


def decode_year(year: int, raw: str) -> list[dict]:
    d = date(year, 1, 1)
    out: list[dict] = []
    for ch in raw:
        out.append({"date": d, "type": int(ch)})
        d += timedelta(days=1)
    return out


def reset_cache() -> None:
    """Тестовый хелпер."""
    with _lock:
        _cache.clear()
