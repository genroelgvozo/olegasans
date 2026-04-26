def test_register_creates_user_and_sets_cookies(client):
    r = client.post("/api/auth/register", json={"email": "new@example.com", "password": "secret123"})
    assert r.status_code == 200
    assert r.json() == {"email": "new@example.com"}
    assert "access_token" in client.cookies
    assert "refresh_token" in client.cookies


def test_register_duplicate_email_returns_409(client):
    payload = {"email": "dup@example.com", "password": "secret123"}
    assert client.post("/api/auth/register", json=payload).status_code == 200
    r = client.post("/api/auth/register", json=payload)
    assert r.status_code == 409
    assert r.json()["detail"] == "Email already registered"


def test_register_short_password_returns_422(client):
    r = client.post("/api/auth/register", json={"email": "a@b.c", "password": "x"})
    assert r.status_code == 422


def test_login_success(client, auth_user):
    r = client.post("/api/auth/login", json={"email": auth_user.email, "password": "password123"})
    assert r.status_code == 200
    assert r.json() == {"email": auth_user.email}
    assert "access_token" in client.cookies


def test_login_wrong_password(client, auth_user):
    r = client.post("/api/auth/login", json={"email": auth_user.email, "password": "WRONG"})
    assert r.status_code == 401
    assert r.json()["detail"] == "Invalid credentials"


def test_login_unknown_email(client):
    r = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "x"})
    assert r.status_code == 401


def test_me_unauthenticated_returns_401(client):
    r = client.get("/api/auth/me")
    assert r.status_code == 401


def test_me_returns_current_user(auth_client, auth_user):
    r = auth_client.get("/api/auth/me")
    assert r.status_code == 200
    assert r.json() == {"email": auth_user.email}


def test_logout_clears_cookies(auth_client):
    r = auth_client.post("/api/auth/logout")
    assert r.status_code == 200
    r = auth_client.get("/api/auth/me")
    assert r.status_code == 401


def test_refresh_with_valid_refresh_token(auth_client):
    r = auth_client.post("/api/auth/refresh")
    assert r.status_code == 200
    r = auth_client.get("/api/auth/me")
    assert r.status_code == 200


def test_refresh_without_refresh_token(client):
    r = client.post("/api/auth/refresh")
    assert r.status_code == 401


def test_get_current_user_no_longer_refreshes_silently(client, auth_user):
    r = client.post("/api/auth/login", json={"email": auth_user.email, "password": "password123"})
    assert r.status_code == 200
    client.cookies.delete("access_token")
    r = client.get("/api/auth/me")
    assert r.status_code == 401
