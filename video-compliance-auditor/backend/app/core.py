from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "AI Video Compliance & Safety Auditor"
    environment: str = "local"
    database_url: str = "postgresql+psycopg://postgres:postgres@postgres:5432/video_compliance"
    frontend_origin: str = "http://localhost:3000"
    videodb_api_key: str | None = None
    videodb_collection_id: str | None = None
    openai_api_key: str | None = None
    openai_vision_model: str = "gpt-4.1-mini"
    analysis_mode: str = "videodb_only"
    use_mock_ai: bool = True
    use_mock_video: bool = True
    evidence_clip_padding_before: int = 5
    evidence_clip_padding_after: int = 10

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


@lru_cache
def get_settings() -> Settings:
    return Settings()
