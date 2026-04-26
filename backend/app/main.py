from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.errors import register_exception_handlers
from app.core.logging import install as install_logging
from app.routers import auth, calendar, employees, jira, portfolios, tags, tasks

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

app.include_router(auth.router)
app.include_router(employees.router)
app.include_router(tasks.router)
app.include_router(tags.router)
app.include_router(jira.router)
app.include_router(portfolios.router)
app.include_router(calendar.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
