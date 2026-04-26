import calendar as _cal
import urllib.request

from app.core.config import settings
from app.core.errors import IntegrationError


def fetch_year_raw(year: int) -> str:
    """Тонкая обёртка над isdayoff.ru. Бросает IntegrationError на любую
    проблему — обработка fallback живёт уровнем выше."""
    url = f"{settings.calendar_api_base_url}/api/getdata?year={year}"
    req = urllib.request.Request(url, headers={"User-Agent": "OlegAsana/0.1"})
    try:
        with urllib.request.urlopen(req, timeout=settings.calendar_api_timeout) as resp:
            if resp.status != 200:
                raise IntegrationError(f"isdayoff status {resp.status} for year={year}")
            body = resp.read().decode("ascii").strip()
    except IntegrationError:
        raise
    except Exception as e:
        raise IntegrationError(f"isdayoff fetch error year={year}: {e}") from e
    expected = 366 if _cal.isleap(year) else 365
    if len(body) != expected or any(c not in "014" for c in body):
        raise IntegrationError(f"isdayoff malformed body for year={year}")
    return body
