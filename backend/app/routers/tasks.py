import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user
from app.models.employee import Employee
from app.models.portfolio import Portfolio
from app.models.tag import Tag
from app.models.task import Task
from app.models.user import User
from app.schemas.task import TaskCreate, TaskUpdate, TaskMove, TaskResponse

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


def _user_employee_ids(db: Session, user: User) -> list[uuid.UUID]:
    return [eid for (eid,) in db.query(Employee.id).filter(Employee.user_id == user.id).all()]


def _resolve_tags(db: Session, user: User, tag_ids: list[uuid.UUID]) -> list[Tag]:
    if not tag_ids:
        return []
    tags = db.query(Tag).filter(Tag.id.in_(tag_ids), Tag.user_id == user.id).all()
    return tags


@router.get("", response_model=list[TaskResponse])
def list_tasks(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    emp_ids = _user_employee_ids(db, user)
    if not emp_ids:
        return []
    q = db.query(Task).options(joinedload(Task.tags), joinedload(Task.portfolio)).filter(Task.employee_id.in_(emp_ids))
    if start_date:
        q = q.filter(Task.end_date >= start_date)
    if end_date:
        q = q.filter(Task.start_date <= end_date)
    return q.order_by(Task.start_date).all()


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(body: TaskCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.id == body.employee_id, Employee.user_id == user.id).first()
    if not emp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
    if body.portfolio_id is not None:
        portfolio = db.query(Portfolio).filter(Portfolio.id == body.portfolio_id, Portfolio.user_id == user.id).first()
        if not portfolio:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Portfolio not found")
    task = Task(
        title=body.title,
        employee_id=body.employee_id,
        start_date=body.start_date,
        end_date=body.end_date,
        portfolio_id=body.portfolio_id,
    )
    task.tags = _resolve_tags(db, user, body.tag_ids)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.put("/{task_id}", response_model=TaskResponse)
def update_task(task_id: uuid.UUID, body: TaskUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    emp_ids = _user_employee_ids(db, user)
    task = db.query(Task).options(joinedload(Task.tags), joinedload(Task.portfolio)).filter(Task.id == task_id, Task.employee_id.in_(emp_ids)).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    data = body.model_dump(exclude_unset=True)
    tag_ids = data.pop("tag_ids", None)
    if "employee_id" in data:
        emp = db.query(Employee).filter(Employee.id == data["employee_id"], Employee.user_id == user.id).first()
        if not emp:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
    if "portfolio_id" in data and data["portfolio_id"] is not None:
        portfolio = db.query(Portfolio).filter(Portfolio.id == data["portfolio_id"], Portfolio.user_id == user.id).first()
        if not portfolio:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Portfolio not found")
    for key, value in data.items():
        setattr(task, key, value)
    if tag_ids is not None:
        task.tags = _resolve_tags(db, user, tag_ids)
    db.commit()
    db.refresh(task)
    return task


@router.patch("/{task_id}/move", response_model=TaskResponse)
def move_task(task_id: uuid.UUID, body: TaskMove, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    emp_ids = _user_employee_ids(db, user)
    task = db.query(Task).options(joinedload(Task.tags), joinedload(Task.portfolio)).filter(Task.id == task_id, Task.employee_id.in_(emp_ids)).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    if body.employee_id is not None:
        emp = db.query(Employee).filter(Employee.id == body.employee_id, Employee.user_id == user.id).first()
        if not emp:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
        task.employee_id = body.employee_id
    if body.start_date is not None:
        task.start_date = body.start_date
    if body.end_date is not None:
        task.end_date = body.end_date
    db.commit()
    db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: uuid.UUID, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    emp_ids = _user_employee_ids(db, user)
    task = db.query(Task).filter(Task.id == task_id, Task.employee_id.in_(emp_ids)).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    db.delete(task)
    db.commit()
