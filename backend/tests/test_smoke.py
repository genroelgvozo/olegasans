from fastapi.testclient import TestClient

from app.main import app


def test_health_no_db():
    with TestClient(app) as client:
        response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_request_id_header_present():
    with TestClient(app) as client:
        response = client.get("/api/health")
    assert "x-request-id" in response.headers


def test_me_unauthenticated_returns_401():
    with TestClient(app) as client:
        response = client.get("/api/auth/me")
    assert response.status_code == 401
