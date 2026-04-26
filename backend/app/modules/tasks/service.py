import uuid
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.errors import NotFoundError
from app.modules.employees.models import Employee
from app.modules.portfolios.models import Portfolio
from app.modules.tags.service import resolve_owned_tags
from app.modules.tasks.models import Task
from app.modules.tasks.schemas import TaskCreate, TaskMove, TaskUpdate


def _user_employee_ids_subq(user_id: uuid.UUID):
    return select(Employee.id).where(Employee.user_id == user_id)


def _assert_owned_employee(db: Session, user_id: uuid.UUID, employee_id: uuid.UUID) -> None:
    stmt = select(Employee.id).where(Employee.id == employee_id, Employee.user_id == user_id)
    if db.execute(stmt).scalar_one_or_none() is None:
        raise NotFoundError("Employee not found")


def _assert_owned_portfolio(db: Session, user_id: uuid.UUID, portfolio_id: uuid.UUID) -> None:
    stmt = select(Portfolio.id).where(Portfolio.id == portfolio_id, Portfolio.user_id == user_id)
    if db.execute(stmt).scalar_one_or_none() is None:
        raise NotFoundError("Portfolio not found")


def _get_owned_task(db: Session, user_id: uuid.UUID, task_id: uuid.UUID) -> Task:
    stmt = (
        select(Task)
        .options(joinedload(Task.tags), joinedload(Task.portfolio))
        .where(Task.id == task_id, Task.employee_id.in_(_user_employee_ids_subq(user_id)))
    )
    task = db.execute(stmt).unique().scalar_one_or_none()
    if task is None:
        raise NotFoundError("Task not found")
    return task


def list_tasks(
    db: Session,
    user_id: uuid.UUID,
    start_date: date | None = None,
    end_date: date | None = None,
) -> list[Task]:
    stmt = (
        select(Task)
        .options(joinedload(Task.tags), joinedload(Task.portfolio))
        .where(Task.employee_id.in_(_user_employee_ids_subq(user_id)))
    )
    if start_date is not None:
        stmt = stmt.where(Task.end_date >= start_date)
    if end_date is not None:
        stmt = stmt.where(Task.start_date <= end_date)
    stmt = stmt.order_by(Task.start_date)
    return list(db.execute(stmt).unique().scalars())


def create_task(db: Session, user_id: uuid.UUID, data: TaskCreate) -> Task:
    _assert_owned_employee(db, user_id, data.employee_id)
    if data.portfolio_id is not None:
        _assert_owned_portfolio(db, user_id, data.portfolio_id)
    task = Task(
        title=data.title,
        employee_id=data.employee_id,
        start_date=data.start_date,
        end_date=data.end_date,
        portfolio_id=data.portfolio_id,
    )
    task.tags = resolve_owned_tags(db, user_id, data.tag_ids)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def update_task(db: Session, user_id: uuid.UUID, task_id: uuid.UUID, data: TaskUpdate) -> Task:
    task = _get_owned_task(db, user_id, task_id)
    fields = data.model_dump(exclude_unset=True)
    tag_ids = fields.pop("tag_ids", None)

    if "employee_id" in fields and fields["employee_id"] is not None:
        _assert_owned_employee(db, user_id, fields["employee_id"])
    if "portfolio_id" in fields and fields["portfolio_id"] is not None:
        _assert_owned_portfolio(db, user_id, fields["portfolio_id"])

    for key, value in fields.items():
        setattr(task, key, value)
    if tag_ids is not None:
        task.tags = resolve_owned_tags(db, user_id, tag_ids)

    db.commit()
    db.refresh(task)
    return task


def move_task(db: Session, user_id: uuid.UUID, task_id: uuid.UUID, data: TaskMove) -> Task:
    task = _get_owned_task(db, user_id, task_id)
    if data.employee_id is not None:
        _assert_owned_employee(db, user_id, data.employee_id)
        task.employee_id = data.employee_id
    if data.start_date is not None:
        task.start_date = data.start_date
    if data.end_date is not None:
        task.end_date = data.end_date
    db.commit()
    db.refresh(task)
    return task


def delete_task(db: Session, user_id: uuid.UUID, task_id: uuid.UUID) -> None:
    task = _get_owned_task(db, user_id, task_id)
    db.delete(task)
    db.commit()
