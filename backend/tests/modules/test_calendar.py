from unittest.mock import patch

import pytest

from app.modules.calendar import service as cal_service


@pytest.fixture(autouse=True)
def _clear_cache():
    cal_service.reset_cache()
    yield
    cal_service.reset_cache()


def test_calendar_requires_auth(client):
    assert client.get("/api/calendar?years=2026").status_code == 401


def test_calendar_returns_decoded_year(auth_client):
    raw_2026 = "0" * 365  # not a leap year
    with patch(
        "app.modules.calendar.service.fetch_year_raw",
        return_value=raw_2026,
    ):
        r = auth_client.get("/api/calendar?years=2026")
    assert r.status_code == 200
    body = r.json()
    assert len(body["years"]) == 1
    assert body["years"][0]["source"] == "isdayoff"
    assert body["years"][0]["days"][0] == {"date": "2026-01-01", "type": 0}
    assert len(body["years"][0]["days"]) == 365


def test_calendar_returns_fallback_on_error(auth_client):
    with patch(
        "app.modules.calendar.service.fetch_year_raw",
        side_effect=Exception("network down"),
    ):
        r = auth_client.get("/api/calendar?years=2026")
    assert r.status_code == 200
    assert r.json()["years"][0]["source"] == "fallback"
    assert r.json()["years"][0]["days"] == []


def test_calendar_dedups_years_preserving_order(auth_client):
    raw = "0" * 365
    with patch("app.modules.calendar.service.fetch_year_raw", return_value=raw):
        r = auth_client.get("/api/calendar?years=2026&years=2027&years=2026")
    assert [y["year"] for y in r.json()["years"]] == [2026, 2027]


def test_calendar_rejects_too_many_years(auth_client):
    r = auth_client.get("/api/calendar?years=2020&years=2021&years=2022&years=2023&years=2024&years=2025")
    assert r.status_code == 400


def test_calendar_rejects_year_out_of_range(auth_client):
    assert auth_client.get("/api/calendar?years=1999").status_code == 400
    assert auth_client.get("/api/calendar?years=2200").status_code == 400


def test_get_year_raw_caches(monkeypatch):
    calls = {"n": 0}

    def fake(year):
        calls["n"] += 1
        return "0" * 365

    monkeypatch.setattr("app.modules.calendar.service.fetch_year_raw", fake)
    cal_service.get_year_raw(2025)
    cal_service.get_year_raw(2025)
    assert calls["n"] == 1
