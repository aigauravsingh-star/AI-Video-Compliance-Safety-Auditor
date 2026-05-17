from datetime import datetime
from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class Inspection(Base):
    __tablename__ = "inspections"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    site_name: Mapped[str] = mapped_column(String(255))
    industry_type: Mapped[str] = mapped_column(String(120))
    facility_subtype: Mapped[str | None] = mapped_column(String(120), nullable=True)
    country: Mapped[str | None] = mapped_column(String(80), nullable=True)
    sop_source: Mapped[str | None] = mapped_column(String(60), nullable=True)
    sop_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    inspection_type: Mapped[str] = mapped_column(String(120))
    source_type: Mapped[str] = mapped_column(String(40))
    video_source: Mapped[str | None] = mapped_column(Text, nullable=True)
    videodb_video_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    visual_index_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[str] = mapped_column(String(40), default="queued")
    progress_step: Mapped[str] = mapped_column(String(80), default="queued")
    risk_score: Mapped[int] = mapped_column(Integer, default=100)
    disclaimer: Mapped[str] = mapped_column(
        Text,
        default="AI-assisted pre-audit report. Requires human verification. Not a legal certification.",
    )
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    findings: Mapped[list["Finding"]] = relationship(back_populates="inspection", cascade="all, delete-orphan")
    checklist_results: Mapped[list["ChecklistResult"]] = relationship(
        back_populates="inspection", cascade="all, delete-orphan"
    )


class Finding(Base):
    __tablename__ = "findings"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    inspection_id: Mapped[int] = mapped_column(ForeignKey("inspections.id"), index=True)
    checklist_item_id: Mapped[str] = mapped_column(String(120), index=True)
    title: Mapped[str] = mapped_column(String(255))
    severity: Mapped[str] = mapped_column(String(30))
    confidence: Mapped[float] = mapped_column(Float)
    timestamp_seconds: Mapped[float] = mapped_column(Float)
    description: Mapped[str] = mapped_column(Text)
    evidence_description: Mapped[str] = mapped_column(Text)
    recommended_fix: Mapped[str] = mapped_column(Text)
    needs_human_review: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    inspection: Mapped["Inspection"] = relationship(back_populates="findings")
    evidence_clips: Mapped[list["EvidenceClip"]] = relationship(back_populates="finding", cascade="all, delete-orphan")


class EvidenceClip(Base):
    __tablename__ = "evidence_clips"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    finding_id: Mapped[int] = mapped_column(ForeignKey("findings.id"), index=True)
    start_seconds: Mapped[float] = mapped_column(Float)
    end_seconds: Mapped[float] = mapped_column(Float)
    clip_url: Mapped[str] = mapped_column(Text)
    thumbnail_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    finding: Mapped["Finding"] = relationship(back_populates="evidence_clips")


class ChecklistTemplate(Base):
    __tablename__ = "checklist_templates"

    id: Mapped[str] = mapped_column(String(120), primary_key=True)
    title: Mapped[str] = mapped_column(String(255))
    severity_if_failed: Mapped[str] = mapped_column(String(30))
    search_queries: Mapped[str] = mapped_column(Text)
    recommended_fix: Mapped[str] = mapped_column(Text)


class ChecklistResult(Base):
    __tablename__ = "checklist_results"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    inspection_id: Mapped[int] = mapped_column(ForeignKey("inspections.id"), index=True)
    checklist_item_id: Mapped[str] = mapped_column(String(120), index=True)
    title: Mapped[str] = mapped_column(String(255))
    status: Mapped[str] = mapped_column(String(20))  # pass | fail | unknown
    severity: Mapped[str] = mapped_column(String(30))
    confidence: Mapped[float] = mapped_column(Float)
    timestamp_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    description: Mapped[str] = mapped_column(Text)
    evidence_description: Mapped[str] = mapped_column(Text)
    recommended_fix: Mapped[str] = mapped_column(Text)
    needs_human_review: Mapped[bool] = mapped_column(default=True)
    evidence_clip_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    evidence_thumbnail_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    inspection: Mapped["Inspection"] = relationship(back_populates="checklist_results")
