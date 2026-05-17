import shutil
from pathlib import Path
from tempfile import NamedTemporaryFile
from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Inspection
from app.schemas import InspectionListItem, InspectionRead, QARequest, QAResponse
from app.services.inspection_service import InspectionService, process_inspection_task, rerun_inspection_task
from app.services.videodb_service import VideoDBService


router = APIRouter(prefix="/api/inspections", tags=["inspections"])


@router.post("", response_model=InspectionRead, status_code=201)
def create_inspection(
    background_tasks: BackgroundTasks,
    site_name: str = Form(...),
    industry_type: str = Form(...),
    facility_subtype: str | None = Form(None),
    country: str | None = Form(None),
    sop_source: str | None = Form(None),
    sop_url: str | None = Form(None),
    inspection_type: str = Form(...),
    youtube_url: str | None = Form(None),
    video_file: UploadFile | None = File(None),
    db: Session = Depends(get_db),
):
    youtube_url = youtube_url.strip() if youtube_url else None
    facility_subtype = facility_subtype.strip() if facility_subtype else None
    country = country.strip() if country else None
    sop_source = sop_source.strip() if sop_source else None
    sop_url = sop_url.strip() if sop_url else None
    if video_file and not video_file.filename:
        video_file = None
    if not youtube_url and not video_file:
        raise HTTPException(status_code=422, detail="Provide either video_file or youtube_url.")
    if youtube_url and video_file:
        raise HTTPException(status_code=422, detail="Provide only one video source.")

    file_path = None
    source_type = "youtube" if youtube_url else "upload"
    if video_file:
        suffix = Path(video_file.filename or "upload.mp4").suffix or ".mp4"
        tmp = NamedTemporaryFile(delete=False, suffix=suffix)
        with tmp:
            shutil.copyfileobj(video_file.file, tmp)
        file_path = tmp.name

    inspection = Inspection(
        site_name=site_name,
        industry_type=industry_type,
        facility_subtype=facility_subtype,
        country=country,
        sop_source=sop_source,
        sop_url=sop_url,
        inspection_type=inspection_type,
        source_type=source_type,
        video_source=youtube_url or (video_file.filename if video_file else None),
        status="queued",
        progress_step="queued",
    )
    db.add(inspection)
    db.commit()
    db.refresh(inspection)
    background_tasks.add_task(process_inspection_task, inspection.id, file_path)
    return inspection


@router.get("", response_model=list[InspectionListItem])
def list_inspections(db: Session = Depends(get_db)):
    return db.query(Inspection).order_by(Inspection.created_at.desc()).all()


@router.get("/{inspection_id}", response_model=InspectionRead)
def get_inspection(inspection_id: int, db: Session = Depends(get_db)):
    inspection = InspectionService(db).get_detail(inspection_id)
    if not inspection:
        raise HTTPException(status_code=404, detail="Inspection not found")
    return inspection


@router.post("/{inspection_id}/rerun", response_model=InspectionRead)
def rerun_inspection(inspection_id: int, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    inspection = db.get(Inspection, inspection_id)
    if not inspection:
        raise HTTPException(status_code=404, detail="Inspection not found")
    background_tasks.add_task(rerun_inspection_task, inspection_id)
    return inspection


@router.post("/{inspection_id}/qa", response_model=QAResponse)
def ask_video(inspection_id: int, payload: QARequest, db: Session = Depends(get_db)):
    inspection = InspectionService(db).get_detail(inspection_id)
    if not inspection:
        raise HTTPException(status_code=404, detail="Inspection not found")
    if not inspection.videodb_video_id or not inspection.visual_index_id:
        raise HTTPException(status_code=409, detail="Video is not ready for Q&A yet.")

    video_service = VideoDBService()
    moments = video_service.search_moments(
        video_id=inspection.videodb_video_id,
        index_id=inspection.visual_index_id,
        query=payload.question,
        limit=6,
    )
    enriched = []
    for moment in moments[:4]:
        start = max(0.0, moment.timestamp - 5.0)
        end = moment.timestamp + 10.0
        clip = video_service.generate_evidence_clip(video_id=inspection.videodb_video_id, start=start, end=end)
        enriched.append(
            {
                "timestamp_seconds": moment.timestamp,
                "confidence": moment.confidence,
                "text": moment.text,
                "clip_url": clip.clip_url,
                "thumbnail_url": moment.frame_url or clip.thumbnail_url,
            }
        )

    answer = (
        f"Found {len(enriched)} relevant moments from VideoDB. Review the clips and thumbnails for evidence. "
        "This is a pre-audit assistant output and requires human verification."
    )
    return {"answer": answer, "moments": enriched, "needs_human_review": True}
