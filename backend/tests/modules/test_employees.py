def test_list_employees_requires_auth(client):
    assert client.get("/api/employees").status_code == 401


def test_create_list_update_delete(auth_client):
    r = auth_client.post(
        "/api/employees",
        json={"name": "Иван", "position": "Backend", "color": "#abcdef"},
    )
    assert r.status_code == 201
    created = r.json()
    assert created["name"] == "Иван"
    assert created["position"] == "Backend"
    assert created["color"] == "#abcdef"

    employee_id = created["id"]
    items = auth_client.get("/api/employees").json()
    assert len(items) == 1
    assert items[0]["id"] == employee_id

    r = auth_client.put(
        f"/api/employees/{employee_id}",
        json={"position": "Tech Lead"},
    )
    assert r.status_code == 200
    assert r.json()["position"] == "Tech Lead"
    assert r.json()["name"] == "Иван"

    assert auth_client.delete(f"/api/employees/{employee_id}").status_code == 204
    assert auth_client.get("/api/employees").json() == []


def test_update_unknown_employee_returns_404(auth_client):
    fake_id = "00000000-0000-0000-0000-000000000000"
    r = auth_client.put(f"/api/employees/{fake_id}", json={"name": "X"})
    assert r.status_code == 404


def test_delete_unknown_employee_returns_404(auth_client):
    fake_id = "00000000-0000-0000-0000-000000000000"
    assert auth_client.delete(f"/api/employees/{fake_id}").status_code == 404


def test_user_cannot_see_other_users_employees(client, db_session):
    from app.core.security import hash_password
    from app.modules.users.models import User

    a = User(email="a@example.com", password_hash=hash_password("password123"))
    b = User(email="b@example.com", password_hash=hash_password("password123"))
    db_session.add_all([a, b])
    db_session.commit()

    client.post("/api/auth/login", json={"email": "a@example.com", "password": "password123"})
    a_emp = client.post("/api/employees", json={"name": "A's emp"}).json()

    client.post("/api/auth/logout")
    client.post("/api/auth/login", json={"email": "b@example.com", "password": "password123"})

    assert client.get("/api/employees").json() == []
    assert client.put(f"/api/employees/{a_emp['id']}", json={"name": "stolen"}).status_code == 404
    assert client.delete(f"/api/employees/{a_emp['id']}").status_code == 404
