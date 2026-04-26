from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.errors import register_exception_handlers
from app.core.logging import install as install_logging
from app.modules.auth.router import router as auth_router
from app.modules.calendar.router import router as calendar_router
from app.modules.employees.router import router as employees_router
from app.modules.portfolios.router import jira_router, router as portfolios_router
from app.modules.tags.router import router as tags_router
from app.modules.tasks.router import router as tasks_router

app = FastAPI(title="OlegAsana", version="0.1.0")

install_logging(app)
register_exception_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(employees_router)
app.include_router(tasks_router)
app.include_router(tags_router)
app.include_router(jira_router)
app.include_router(portfolios_router)
app.include_router(calendar_router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
