from datetime import datetime
from pydantic import BaseModel, Field, HttpUrl, model_validator


DISCLAIMER = "AI-assisted pre-audit report. Requires human verification. Not a legal certification."


class InspectionCreate(BaseModel):
    site_name: str = Field(min_length=1, max_length=255)
    industry_type: str = Field(min_length=1, max_length=120)
    inspection_type: str = Field(min_length=1, max_length=120)
    youtube_url: HttpUrl | None = None
    facility_subtype: str | None = None
    country: str | None = None
    sop_source: str | None = None
    sop_url: HttpUrl | None = None

    @model_validator(mode="after")
    def require_video_source(self):
        return self


class EvidenceClipRead(BaseModel):
    id: int
    start_seconds: float
    end_seconds: float
    clip_url: str
    thumbnail_url: str | None = None

    model_config = {"from_attributes": True}


class FindingRead(BaseModel):
    id: int
    checklist_item_id: str
    title: str
    severity: str
    confidence: float
    timestamp_seconds: float
    description: str
    evidence_description: str
    recommended_fix: str
    needs_human_review: bool
    evidence_clips: list[EvidenceClipRead] = []

    model_config = {"from_attributes": True}


class ChecklistResultRead(BaseModel):
    id: int
    checklist_item_id: str
    title: str
    status: str
    severity: str
    confidence: float
    timestamp_seconds: float | None
    description: str
    evidence_description: str
    recommended_fix: str
    needs_human_review: bool
    evidence_clip_url: str | None = None
    evidence_thumbnail_url: str | None = None

    model_config = {"from_attributes": True}


class InspectionRead(BaseModel):
    id: int
    site_name: str
    industry_type: str
    facility_subtype: str | None = None
    country: str | None = None
    sop_source: str | None = None
    sop_url: str | None = None
    inspection_type: str
    source_type: str
    video_source: str | None
    videodb_video_id: str | None
    visual_index_id: str | None
    status: str
    progress_step: str
    risk_score: int
    disclaimer: str = DISCLAIMER
    error_message: str | None
    created_at: datetime
    updated_at: datetime
    findings: list[FindingRead] = []
    checklist_results: list[ChecklistResultRead] = []

    model_config = {"from_attributes": True}


class InspectionListItem(BaseModel):
    id: int
    site_name: str
    industry_type: str
    inspection_type: str
    status: str
    progress_step: str
    risk_score: int
    created_at: datetime

    model_config = {"from_attributes": True}
