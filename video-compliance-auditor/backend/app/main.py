from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text
from app.api import inspections_router, reports_router
from app.core import get_settings
from app.database import Base, engine
from app.models import ChecklistTemplate
from app.services.checklist_templates import CHECKLIST_TEMPLATES


settings = get_settings()
app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="AI-assisted pre-audit report requiring human verification. Not a legal certification.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_origin,
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    Base.metadata.create_all(bind=engine)
    ensure_sqlite_schema()
    seed_checklist_templates()


def seed_checklist_templates() -> None:
    from app.database import SessionLocal
    import json

    db = SessionLocal()
    try:
        for item in CHECKLIST_TEMPLATES:
            if db.get(ChecklistTemplate, item["id"]):
                continue
            db.add(
                ChecklistTemplate(
                    id=item["id"],
                    title=item["title"],
                    severity_if_failed=item["severity_if_failed"],
                    search_queries=json.dumps(item["search_queries"]),
                    recommended_fix=item["recommended_fix"],
                )
            )
        db.commit()
    finally:
        db.close()

def ensure_sqlite_schema() -> None:
    if engine.dialect.name != "sqlite":
        return
    inspector = inspect(engine)
    columns = {col["name"] for col in inspector.get_columns("inspections")}
    alters: list[str] = []
    if "facility_subtype" not in columns:
        alters.append("ALTER TABLE inspections ADD COLUMN facility_subtype VARCHAR(120)")
    if "country" not in columns:
        alters.append("ALTER TABLE inspections ADD COLUMN country VARCHAR(80)")
    if "sop_source" not in columns:
        alters.append("ALTER TABLE inspections ADD COLUMN sop_source VARCHAR(60)")
    if "sop_url" not in columns:
        alters.append("ALTER TABLE inspections ADD COLUMN sop_url TEXT")
    if not alters:
        return
    with engine.begin() as conn:
        for stmt in alters:
            conn.execute(text(stmt))


app.include_router(inspections_router)
app.include_router(reports_router)


@app.get("/health")
def health():
    return {"status": "ok", "disclaimer": "AI-assisted pre-audit report requiring human verification."}


@app.get("/api/system/status")
def system_status():
    analysis_provider = "videodb" if settings.analysis_mode == "videodb_only" else "openai"
    return {
        "environment": settings.environment,
        "video_provider": "mock" if settings.use_mock_video else "videodb",
        "analysis_mode": settings.analysis_mode,
        "analysis_provider": analysis_provider,
        "ai_provider": "optional_openai" if analysis_provider == "videodb" else "openai",
        "using_real_videodb": not settings.use_mock_video,
        "using_real_openai": bool(settings.openai_api_key) and analysis_provider == "openai",
        "has_videodb_api_key": bool(settings.videodb_api_key),
        "has_openai_api_key": bool(settings.openai_api_key),
        "disclaimer": "AI-assisted pre-audit report. Requires human verification. Not a legal certification.",
    }
