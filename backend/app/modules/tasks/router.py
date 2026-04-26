import uuid
from datetime import date

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.modules.auth.deps import get_current_user
from app.modules.tasks import service
from app.modules.tasks.schemas import TaskCreate, TaskMove, TaskResponse, TaskUpdate
from app.modules.users.models import User

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.get("", response_model=list[TaskResponse])
def list_tasks(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return service.list_tasks(db, user.id, start_date, end_date)


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    body: TaskCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return service.create_task(db, user.id, body)


@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: uuid.UUID,
    body: TaskUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return service.update_task(db, user.id, task_id, body)


@router.patch("/{task_id}/move", response_model=TaskResponse)
def move_task(
    task_id: uuid.UUID,
    body: TaskMove,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return service.move_task(db, user.id, task_id, body)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    service.delete_task(db, user.id, task_id)
