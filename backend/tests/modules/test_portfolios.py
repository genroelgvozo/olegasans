from datetime import date
from unittest.mock import patch

import pytest


@pytest.fixture(autouse=True)
def _clear_jira_token(monkeypatch):
    """По умолчанию все тесты модуля идут с пустым токеном; конкретные тесты
    включают его явным monkeypatch.setattr."""
    monkeypatch.setattr("app.core.config.settings.jira_bot_token", "")
    yield


def _fake_issues(team_name: str) -> list[dict]:
    return [
        {
            "jira_key": "PORTFOLIO-1",
            "summary": "Project A",
            "status": "Development: In progress",
            "start_date": date(2026, 1, 10),
            "end_date": date(2026, 3, 1),
            "color": "#aaaaaa",
        },
        {
            "jira_key": "PORTFOLIO-2",
            "summary": "Project B",
            "status": "Decomposition: Done",
            "start_date": None,
            "end_date": None,
            "color": "#bbbbbb",
        },
    ]


def test_list_requires_auth(client):
    assert client.get("/api/portfolios").status_code == 401


def test_clear_requires_auth(client):
    assert client.delete("/api/portfolios").status_code == 401


def test_jira_status_when_unconfigured(auth_client):
    r = auth_client.get("/api/jira/status")
    assert r.status_code == 200
    body = r.json()
    assert body["configured"] is False
    assert "base_url" in body


def test_jira_status_when_configured(auth_client, monkeypatch):
    monkeypatch.setattr("app.core.config.settings.jira_bot_token", "fake")
    body = auth_client.get("/api/jira/status").json()
    assert body["configured"] is True


def test_sync_requires_jira_token(auth_client):
    r = auth_client.post("/api/portfolios/sync", json={"team_name": "Team A"})
    assert r.status_code == 400
    assert r.json()["detail"] == "Jira bot token not configured"


def test_sync_creates_then_updates_then_removes(auth_client, monkeypatch):
    monkeypatch.setattr("app.core.config.settings.jira_bot_token", "fake-token")

    with patch(
        "app.modules.portfolios.integrations.jira_client.fetch_portfolio_issues",
        side_effect=lambda team: _fake_issues(team),
    ):
        r = auth_client.post("/api/portfolios/sync", json={"team_name": "Team A"})
    assert r.status_code == 200, r.text
    keys = sorted(p["jira_key"] for p in r.json()["portfolios"])
    assert keys == ["PORTFOLIO-1", "PORTFOLIO-2"]

    def _only_one(team):
        return [
            {
                "jira_key": "PORTFOLIO-1",
                "summary": "Project A (renamed)",
                "status": "Decomposition: Done",
                "start_date": None,
                "end_date": None,
                "color": "#cccccc",
            },
        ]

    with patch(
        "app.modules.portfolios.integrations.jira_client.fetch_portfolio_issues",
        side_effect=_only_one,
    ):
        r = auth_client.post("/api/portfolios/sync", json={"team_name": "Team A"})
    assert r.status_code == 200
    body = r.json()
    assert len(body["portfolios"]) == 1
    assert body["portfolios"][0]["summary"] == "Project A (renamed)"


def test_sync_jira_error_returns_502_and_does_not_persist(auth_client, monkeypatch):
    monkeypatch.setattr("app.core.config.settings.jira_bot_token", "fake-token")

    with patch(
        "app.modules.portfolios.integrations.jira_client.fetch_portfolio_issues",
        side_effect=Exception("boom"),
    ):
        r = auth_client.post("/api/portfolios/sync", json={"team_name": "Team A"})
    assert r.status_code == 502
    assert auth_client.get("/api/portfolios").json() == []


def test_clear_deletes_user_portfolios(auth_client, monkeypatch):
    monkeypatch.setattr("app.core.config.settings.jira_bot_token", "fake-token")
    with patch(
        "app.modules.portfolios.integrations.jira_client.fetch_portfolio_issues",
        side_effect=lambda team: _fake_issues(team),
    ):
        auth_client.post("/api/portfolios/sync", json={"team_name": "Team A"})

    assert len(auth_client.get("/api/portfolios").json()) == 2
    assert auth_client.delete("/api/portfolios").status_code == 204
    assert auth_client.get("/api/portfolios").json() == []
