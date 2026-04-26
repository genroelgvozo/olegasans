import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.modules.employees.models import Employee
from app.modules.employees.schemas import EmployeeCreate, EmployeeUpdate


def list_employees(db: Session, user_id: uuid.UUID) -> list[Employee]:
    stmt = select(Employee).where(Employee.user_id == user_id).order_by(Employee.created_at)
    return list(db.execute(stmt).scalars())


def _get_owned(db: Session, user_id: uuid.UUID, employee_id: uuid.UUID) -> Employee:
    stmt = select(Employee).where(Employee.id == employee_id, Employee.user_id == user_id)
    employee = db.execute(stmt).scalar_one_or_none()
    if employee is None:
        raise NotFoundError("Employee not found")
    return employee


def create_employee(db: Session, user_id: uuid.UUID, data: EmployeeCreate) -> Employee:
    employee = Employee(**data.model_dump(), user_id=user_id)
    db.add(employee)
    db.commit()
    db.refresh(employee)
    return employee


def update_employee(
    db: Session, user_id: uuid.UUID, employee_id: uuid.UUID, data: EmployeeUpdate
) -> Employee:
    employee = _get_owned(db, user_id, employee_id)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(employee, key, value)
    db.commit()
    db.refresh(employee)
    return employee


def delete_employee(db: Session, user_id: uuid.UUID, employee_id: uuid.UUID) -> None:
    employee = _get_owned(db, user_id, employee_id)
    db.delete(employee)
    db.commit()
