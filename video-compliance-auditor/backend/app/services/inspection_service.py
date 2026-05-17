from pathlib import Path
import logging
from sqlalchemy.orm import Session, selectinload
from app.agents.inspection_agent import InspectionAgent
from app.database import SessionLocal
from app.models import ChecklistResult, EvidenceClip, Finding, Inspection
from app.services.videodb_service import VideoDBService


VISUAL_INDEX_PROMPT = (
    "Analyze warehouse, factory, and fire-safety walkthrough scenes. Describe visible safety risks, "
    "blocked emergency exits, fire extinguishers, electrical panels, aisle obstructions, unsafe stacking, "
    "clutter, pallets, boxes, signage, access paths, and any visible evidence that helps a human safety "
    "reviewer verify the scene."
)


logger = logging.getLogger(__name__)


class InspectionService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.video_service = VideoDBService()

    def process(self, inspection_id: int, file_path: str | None = None) -> None:
        inspection = self.db.get(Inspection, inspection_id)
        if not inspection:
            return
        try:
            inspection.status = "processing"
            inspection.progress_step = "uploading"
            self.db.commit()

            video_id = self.video_service.upload_video(
                file_path=file_path,
                url=inspection.video_source if inspection.source_type == "youtube" else None,
            )
            inspection.videodb_video_id = video_id
            inspection.progress_step = "indexing"
            self.db.commit()

            index_id = self.video_service.create_visual_index(video_id=video_id, prompt=VISUAL_INDEX_PROMPT)
            inspection.visual_index_id = index_id
            inspection.progress_step = "analyzing"
            self.db.commit()

            results, risk_score = InspectionAgent(self.video_service).analyze(video_id=video_id, index_id=index_id)
            inspection.progress_step = "generating_report"
            inspection.risk_score = risk_score
            for payload in results:
                clip = payload.pop("evidence_clip", None)
                thumbnail_url = payload.pop("evidence_thumbnail_url", None)
                self.db.add(
                    ChecklistResult(
                        inspection_id=inspection.id,
                        evidence_clip_url=clip.clip_url if clip else None,
                        evidence_thumbnail_url=(clip.thumbnail_url if clip and clip.thumbnail_url else thumbnail_url),
                        **payload,
                    )
                )
                if payload["status"] == "fail" and clip:
                    finding = Finding(
                        inspection_id=inspection.id,
                        checklist_item_id=payload["checklist_item_id"],
                        title=payload["title"],
                        severity=payload["severity"],
                        confidence=payload["confidence"],
                        timestamp_seconds=float(payload["timestamp_seconds"] or 0),
                        description=payload["description"],
                        evidence_description=payload["evidence_description"],
                        recommended_fix=payload["recommended_fix"],
                        needs_human_review=payload["needs_human_review"],
                    )
                    self.db.add(finding)
                    self.db.flush()
                    self.db.add(
                        EvidenceClip(
                            finding_id=finding.id,
                            start_seconds=clip.start,
                            end_seconds=clip.end,
                            clip_url=clip.clip_url,
                            thumbnail_url=clip.thumbnail_url,
                        )
                    )
            inspection.status = "completed"
            inspection.progress_step = "completed"
            self.db.commit()
        except Exception as exc:
            logger.exception("Inspection %s failed during %s", inspection_id, inspection.progress_step)
            inspection.status = "failed"
            inspection.progress_step = "failed"
            inspection.error_message = str(exc)
            self.db.commit()
        finally:
            if file_path:
                path = Path(file_path)
                if path.exists():
                    path.unlink()

    def get_detail(self, inspection_id: int) -> Inspection | None:
        return (
            self.db.query(Inspection)
            .options(
                selectinload(Inspection.findings).selectinload(Finding.evidence_clips),
                selectinload(Inspection.checklist_results),
            )
            .filter(Inspection.id == inspection_id)
            .first()
        )

    def rerun(self, inspection_id: int) -> None:
        inspection = self.db.get(Inspection, inspection_id)
        if not inspection:
            return

        inspection.status = "queued"
        inspection.progress_step = "queued"
        inspection.risk_score = 100
        inspection.error_message = None
        inspection.findings.clear()
        inspection.checklist_results.clear()
        self.db.commit()

        if inspection.videodb_video_id and inspection.visual_index_id:
            self.process_from_existing_videodb(inspection_id)
            return

        if inspection.source_type == "upload":
            inspection.status = "failed"
            inspection.progress_step = "failed"
            inspection.error_message = "Cannot rerun an uploaded video without re-uploading the file."
            self.db.commit()
            return

        self.process(inspection_id, file_path=None)

    def process_from_existing_videodb(self, inspection_id: int) -> None:
        inspection = self.db.get(Inspection, inspection_id)
        if not inspection:
            return
        if not inspection.videodb_video_id or not inspection.visual_index_id:
            raise RuntimeError("Missing VideoDB video_id or visual_index_id for rerun.")
        try:
            inspection.status = "processing"
            inspection.progress_step = "analyzing"
            self.db.commit()

            results, risk_score = InspectionAgent(self.video_service).analyze(
                video_id=inspection.videodb_video_id,
                index_id=inspection.visual_index_id,
            )
            inspection.progress_step = "generating_report"
            inspection.risk_score = risk_score
            for payload in results:
                clip = payload.pop("evidence_clip", None)
                thumbnail_url = payload.pop("evidence_thumbnail_url", None)
                self.db.add(
                    ChecklistResult(
                        inspection_id=inspection.id,
                        evidence_clip_url=clip.clip_url if clip else None,
                        evidence_thumbnail_url=(clip.thumbnail_url if clip and clip.thumbnail_url else thumbnail_url),
                        **payload,
                    )
                )
                if payload["status"] == "fail" and clip:
                    finding = Finding(
                        inspection_id=inspection.id,
                        checklist_item_id=payload["checklist_item_id"],
                        title=payload["title"],
                        severity=payload["severity"],
                        confidence=payload["confidence"],
                        timestamp_seconds=float(payload["timestamp_seconds"] or 0),
                        description=payload["description"],
                        evidence_description=payload["evidence_description"],
                        recommended_fix=payload["recommended_fix"],
                        needs_human_review=payload["needs_human_review"],
                    )
                    self.db.add(finding)
                    self.db.flush()
                    self.db.add(
                        EvidenceClip(
                            finding_id=finding.id,
                            start_seconds=clip.start,
                            end_seconds=clip.end,
                            clip_url=clip.clip_url,
                            thumbnail_url=clip.thumbnail_url,
                        )
                    )
            inspection.status = "completed"
            inspection.progress_step = "completed"
            self.db.commit()
        except Exception:
            logger.exception("Inspection %s failed during rerun", inspection_id)
            inspection.status = "failed"
            inspection.progress_step = "failed"
            inspection.error_message = "Rerun failed. See server logs for details."
            self.db.commit()


def process_inspection_task(inspection_id: int, file_path: str | None = None) -> None:
    db = SessionLocal()
    try:
        InspectionService(db).process(inspection_id, file_path)
    finally:
        db.close()


def rerun_inspection_task(inspection_id: int) -> None:
    db = SessionLocal()
    try:
        InspectionService(db).rerun(inspection_id)
    finally:
        db.close()
