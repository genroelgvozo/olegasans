from datetime import date, timedelta


def _employee(auth_client, name="Иван") -> dict:
    r = auth_client.post("/api/employees", json={"name": name})
    assert r.status_code == 201
    return r.json()


def _tag(auth_client, name="backend") -> dict:
    r = auth_client.post("/api/tags", json={"name": name})
    assert r.status_code == 201
    return r.json()


def test_list_requires_auth(client):
    assert client.get("/api/tasks").status_code == 401


def test_list_empty_when_no_employees(auth_client):
    assert auth_client.get("/api/tasks").json() == []


def test_create_with_unknown_employee_returns_404(auth_client):
    r = auth_client.post(
        "/api/tasks",
        json={
            "title": "X",
            "employee_id": "00000000-0000-0000-0000-000000000000",
            "start_date": "2026-01-01",
            "end_date": "2026-01-02",
        },
    )
    assert r.status_code == 404


def test_create_invalid_dates_returns_422(auth_client):
    emp = _employee(auth_client)
    r = auth_client.post(
        "/api/tasks",
        json={
            "title": "X",
            "employee_id": emp["id"],
            "start_date": "2026-01-10",
            "end_date": "2026-01-01",
        },
    )
    assert r.status_code == 422


def test_create_list_update_move_delete(auth_client):
    emp = _employee(auth_client)
    tag = _tag(auth_client)

    r = auth_client.post(
        "/api/tasks",
        json={
            "title": "Spec",
            "employee_id": emp["id"],
            "start_date": "2026-01-10",
            "end_date": "2026-01-15",
            "tag_ids": [tag["id"]],
        },
    )
    assert r.status_code == 201
    task = r.json()
    assert task["title"] == "Spec"
    assert len(task["tags"]) == 1
    assert task["tags"][0]["id"] == tag["id"]
    assert task["portfolio"] is None

    items = auth_client.get("/api/tasks").json()
    assert len(items) == 1

    r = auth_client.put(
        f"/api/tasks/{task['id']}",
        json={"title": "Spec v2", "tag_ids": []},
    )
    assert r.status_code == 200
    assert r.json()["title"] == "Spec v2"
    assert r.json()["tags"] == []

    r = auth_client.patch(
        f"/api/tasks/{task['id']}/move",
        json={"start_date": "2026-01-20", "end_date": "2026-01-22"},
    )
    assert r.status_code == 200
    assert r.json()["start_date"] == "2026-01-20"

    assert auth_client.delete(f"/api/tasks/{task['id']}").status_code == 204
    assert auth_client.get("/api/tasks").json() == []


def test_list_filters_by_range(auth_client):
    emp = _employee(auth_client)

    def _create(start, end):
        return auth_client.post(
            "/api/tasks",
            json={
                "title": f"{start}",
                "employee_id": emp["id"],
                "start_date": start,
                "end_date": end,
            },
        ).json()

    _create("2026-01-01", "2026-01-05")
    _create("2026-02-01", "2026-02-05")
    _create("2026-03-01", "2026-03-05")

    items = auth_client.get("/api/tasks?start_date=2026-01-15&end_date=2026-02-15").json()
    assert [t["title"] for t in items] == ["2026-02-01"]


def test_move_to_unknown_employee_returns_404(auth_client):
    emp = _employee(auth_client)
    task = auth_client.post(
        "/api/tasks",
        json={
            "title": "X",
            "employee_id": emp["id"],
            "start_date": "2026-01-01",
            "end_date": "2026-01-02",
        },
    ).json()
    r = auth_client.patch(
        f"/api/tasks/{task['id']}/move",
        json={"employee_id": "00000000-0000-0000-0000-000000000000"},
    )
    assert r.status_code == 404


def test_user_cannot_touch_other_users_tasks(client, db_session):
    from app.core.security import hash_password
    from app.modules.users.models import User

    a = User(email="ta@example.com", password_hash=hash_password("password123"))
    b = User(email="tb@example.com", password_hash=hash_password("password123"))
    db_session.add_all([a, b])
    db_session.commit()

    client.post("/api/auth/login", json={"email": "ta@example.com", "password": "password123"})
    a_emp = client.post("/api/employees", json={"name": "A's emp"}).json()
    a_task = client.post(
        "/api/tasks",
        json={
            "title": "secret",
            "employee_id": a_emp["id"],
            "start_date": "2026-01-01",
            "end_date": "2026-01-02",
        },
    ).json()

    client.post("/api/auth/logout")
    client.post("/api/auth/login", json={"email": "tb@example.com", "password": "password123"})

    assert client.get("/api/tasks").json() == []
    assert client.put(f"/api/tasks/{a_task['id']}", json={"title": "stolen"}).status_code == 404
    assert client.delete(f"/api/tasks/{a_task['id']}").status_code == 404


def test_deleting_employee_cascades_tasks(auth_client):
    emp = _employee(auth_client)
    auth_client.post(
        "/api/tasks",
        json={
            "title": "X",
            "employee_id": emp["id"],
            "start_date": "2026-01-01",
            "end_date": "2026-01-02",
        },
    )
    assert len(auth_client.get("/api/tasks").json()) == 1
    assert auth_client.delete(f"/api/employees/{emp['id']}").status_code == 204
    assert auth_client.get("/api/tasks").json() == []


def test_update_with_other_users_tag_silently_drops_it(client, db_session):
    """resolve_owned_tags игнорирует чужие теги — не падает 404, просто не привязывает."""
    from app.core.security import hash_password
    from app.modules.tags.models import Tag
    from app.modules.users.models import User

    a = User(email="ua@example.com", password_hash=hash_password("password123"))
    b = User(email="ub@example.com", password_hash=hash_password("password123"))
    db_session.add_all([a, b])
    db_session.flush()
    b_tag = Tag(name="B's tag", user_id=b.id)
    db_session.add(b_tag)
    db_session.commit()

    client.post("/api/auth/login", json={"email": "ua@example.com", "password": "password123"})
    emp = client.post("/api/employees", json={"name": "A"}).json()
    task = client.post(
        "/api/tasks",
        json={
            "title": "X",
            "employee_id": emp["id"],
            "start_date": "2026-01-01",
            "end_date": "2026-01-02",
            "tag_ids": [str(b_tag.id)],
        },
    ).json()
    assert task["tags"] == []
