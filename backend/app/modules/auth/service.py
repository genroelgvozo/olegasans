import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError
from app.core.logging import get_logger
from app.core.security import (
    decode_token,
    hash_password,
    verify_password,
)
from app.modules.users.models import User

logger = get_logger(__name__)


def register_user(db: Session, email: str, password: str) -> User:
    existing = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if existing is not None:
        raise ConflictError("Email already registered")
    user = User(email=email, password_hash=hash_password(password))
    db.add(user)
    db.commit()
    db.refresh(user)
    logger.info("user_registered", user_id=str(user.id), email=email)
    return user


def authenticate(db: Session, email: str, password: str) -> User | None:
    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if user is None:
        logger.info("login_failed", email=email, reason="user_not_found")
        return None
    if not verify_password(password, user.password_hash):
        logger.info("login_failed", email=email, reason="bad_password")
        return None
    logger.info("login_succeeded", user_id=str(user.id), email=email)
    return user


def get_user_for_refresh(db: Session, refresh_token: str) -> User | None:
    user_id = decode_token(refresh_token, expected_type="refresh")
    if user_id is None:
        return None
    return db.get(User, uuid.UUID(user_id))


def get_user_by_access_token(db: Session, access_token: str) -> User | None:
    user_id = decode_token(access_token, expected_type="access")
    if user_id is None:
        return None
    return db.get(User, uuid.UUID(user_id))
