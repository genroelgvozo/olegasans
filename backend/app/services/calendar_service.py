import calendar as _cal
import threading
import time
import urllib.request
from datetime import date, timedelta

from app.config import settings

_cache: dict[int, tuple[str, float]] = {}
_lock = threading.Lock()
_CURRENT_YEAR_TTL = 24 * 3600


def _fetch_year_raw(year: int) -> str:
    url = f"{settings.calendar_api_base_url}/api/getdata?year={year}"
    req = urllib.request.Request(url, headers={"User-Agent": "OlegAsana/0.1"})
    with urllib.request.urlopen(req, timeout=settings.calendar_api_timeout) as resp:
        if resp.status != 200:
            raise RuntimeError(f"isdayoff status {resp.status}")
        body = resp.read().decode("ascii").strip()
    expected = 366 if _cal.isleap(year) else 365
    if len(body) != expected or any(c not in "014" for c in body):
        raise RuntimeError(f"isdayoff malformed body for year={year}")
    return body


def get_year_raw(year: int) -> str | None:
    """Cached fetch. Returns None on persistent network/parse failure (caller falls back)."""
    now = time.time()
    cur_year = date.today().year
    with _lock:
        cached = _cache.get(year)
        if cached:
            raw, fetched_at = cached
            if year != cur_year or now - fetched_at < _CURRENT_YEAR_TTL:
                return raw
    try:
        raw = _fetch_year_raw(year)
    except Exception:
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
