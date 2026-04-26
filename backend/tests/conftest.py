import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import app
from app.modules.users.models import User

TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql://olegasana:olegasana@localhost:5432/olegasana_test",
)

_db_available: bool | None = None


def _check_db_available() -> bool:
    global _db_available
    if _db_available is not None:
        return _db_available
    try:
        engine = create_engine(TEST_DATABASE_URL)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        engine.dispose()
        _db_available = True
    except Exception:
        _db_available = False
    return _db_available


@pytest.fixture(scope="session")
def db_engine():
    if not _check_db_available():
        pytest.skip(f"TEST_DATABASE_URL ({TEST_DATABASE_URL}) is not reachable")
    engine = create_engine(TEST_DATABASE_URL)
    Base.metadata.create_all(engine)
    yield engine
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture()
def db_session(db_engine) -> Generator[Session, None, None]:
    """Each test gets a session bound to a connection inside an outer transaction.
    Sessions can call .commit() inside the test — they only release a SAVEPOINT,
    not the outer transaction, which is rolled back at teardown.
    """
    connection = db_engine.connect()
    transaction = connection.begin()
    TestingSession = sessionmaker(bind=connection, expire_on_commit=False)
    session = TestingSession()
    nested = connection.begin_nested()

    @event.listens_for(session, "after_transaction_end")
    def _restart_savepoint(sess, trans):
        nonlocal nested
        if trans.nested and not trans._parent.nested:
            nested = connection.begin_nested()

    try:
        yield session
    finally:
        session.close()
        if transaction.is_active:
            transaction.rollback()
        connection.close()


@pytest.fixture()
def client(db_session) -> Generator[TestClient, None, None]:
    def _override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = _override_get_db
    try:
        with TestClient(app) as c:
            yield c
    finally:
        app.dependency_overrides.pop(get_db, None)


@pytest.fixture()
def auth_user(db_session) -> User:
    user = User(email="test@example.com", password_hash=hash_password("password123"))
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def auth_client(client, auth_user) -> TestClient:
    response = client.post(
        "/api/auth/login",
        json={"email": auth_user.email, "password": "password123"},
    )
    assert response.status_code == 200, response.text
    return client
