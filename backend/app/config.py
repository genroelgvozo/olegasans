from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://olegasana:olegasana@localhost:5432/olegasana"
    secret_key: str = "dev-secret-key-change-in-production"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    jira_base_url: str = "https://jira.hh.ru"
    jira_bot_token: str = ""

    class Config:
        env_file = ".env"


settings = Settings()
