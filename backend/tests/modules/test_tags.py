def test_list_tags_requires_auth(client):
    assert client.get("/api/tags").status_code == 401


def test_create_list_update_delete(auth_client):
    r = auth_client.post("/api/tags", json={"name": "Backend", "color": "#112233"})
    assert r.status_code == 201
    tag_id = r.json()["id"]

    listed = auth_client.get("/api/tags").json()
    assert len(listed) == 1
    assert listed[0]["name"] == "Backend"

    r = auth_client.put(f"/api/tags/{tag_id}", json={"color": "#445566"})
    assert r.status_code == 200
    assert r.json()["color"] == "#445566"

    assert auth_client.delete(f"/api/tags/{tag_id}").status_code == 204
    assert auth_client.get("/api/tags").json() == []


def test_list_tags_sorted_by_name(auth_client):
    auth_client.post("/api/tags", json={"name": "zeta"})
    auth_client.post("/api/tags", json={"name": "alpha"})
    auth_client.post("/api/tags", json={"name": "mike"})
    names = [t["name"] for t in auth_client.get("/api/tags").json()]
    assert names == ["alpha", "mike", "zeta"]


def test_unknown_tag_returns_404(auth_client):
    fake_id = "00000000-0000-0000-0000-000000000000"
    assert auth_client.put(f"/api/tags/{fake_id}", json={"name": "X"}).status_code == 404
    assert auth_client.delete(f"/api/tags/{fake_id}").status_code == 404


def test_resolve_owned_tags_filters_by_user(db_session):
    import uuid

    from app.core.security import hash_password
    from app.modules.tags.models import Tag
    from app.modules.tags.service import resolve_owned_tags
    from app.modules.users.models import User

    a = User(email="a2@example.com", password_hash=hash_password("password123"))
    b = User(email="b2@example.com", password_hash=hash_password("password123"))
    db_session.add_all([a, b])
    db_session.flush()

    a_tag = Tag(name="A's tag", user_id=a.id)
    b_tag = Tag(name="B's tag", user_id=b.id)
    db_session.add_all([a_tag, b_tag])
    db_session.flush()

    fake = uuid.uuid4()
    result = resolve_owned_tags(db_session, a.id, [a_tag.id, b_tag.id, fake])
    assert [t.id for t in result] == [a_tag.id]
