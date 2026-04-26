import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.modules.tags.models import Tag
from app.modules.tags.schemas import TagCreate, TagUpdate


def list_tags(db: Session, user_id: uuid.UUID) -> list[Tag]:
    stmt = select(Tag).where(Tag.user_id == user_id).order_by(Tag.name)
    return list(db.execute(stmt).scalars())


def _get_owned(db: Session, user_id: uuid.UUID, tag_id: uuid.UUID) -> Tag:
    stmt = select(Tag).where(Tag.id == tag_id, Tag.user_id == user_id)
    tag = db.execute(stmt).scalar_one_or_none()
    if tag is None:
        raise NotFoundError("Tag not found")
    return tag


def create_tag(db: Session, user_id: uuid.UUID, data: TagCreate) -> Tag:
    tag = Tag(**data.model_dump(), user_id=user_id)
    db.add(tag)
    db.commit()
    db.refresh(tag)
    return tag


def update_tag(db: Session, user_id: uuid.UUID, tag_id: uuid.UUID, data: TagUpdate) -> Tag:
    tag = _get_owned(db, user_id, tag_id)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(tag, key, value)
    db.commit()
    db.refresh(tag)
    return tag


def delete_tag(db: Session, user_id: uuid.UUID, tag_id: uuid.UUID) -> None:
    tag = _get_owned(db, user_id, tag_id)
    db.delete(tag)
    db.commit()


def resolve_owned_tags(db: Session, user_id: uuid.UUID, tag_ids: list[uuid.UUID]) -> list[Tag]:
    """Возвращает теги пользователя по списку id, в исходном порядке. Молча
    игнорирует id, которые не принадлежат пользователю или не существуют."""
    if not tag_ids:
        return []
    stmt = select(Tag).where(Tag.id.in_(tag_ids), Tag.user_id == user_id)
    by_id = {t.id: t for t in db.execute(stmt).scalars()}
    return [by_id[tid] for tid in tag_ids if tid in by_id]
