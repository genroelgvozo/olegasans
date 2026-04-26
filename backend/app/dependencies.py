import uuid

from fastapi import Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.services.auth_service import decode_token, set_auth_cookies


def get_current_user(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> User:
    token = request.cookies.get("access_token")
    user_id = decode_token(token) if token else None

    if user_id is None:
        # access_token отсутствует или протух — пробуем refresh_token
        refresh = request.cookies.get("refresh_token")
        if not refresh:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
        user_id = decode_token(refresh, expected_type="refresh")
        if user_id is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        # refresh валиден — обновляем оба токена
        uid = uuid.UUID(user_id)
        user = db.get(User, uid)
        if user is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
        set_auth_cookies(response, uid)
        return user

    user = db.get(User, uuid.UUID(user_id))
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user
