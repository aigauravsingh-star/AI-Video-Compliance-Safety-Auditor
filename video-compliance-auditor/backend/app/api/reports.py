from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.inspection_service import InspectionService
from app.services.report_generator import ReportGenerator


router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/{inspection_id}")
def get_report(inspection_id: int, format: str = "html", db: Session = Depends(get_db)):
    inspection = InspectionService(db).get_detail(inspection_id)
    if not inspection:
        raise HTTPException(status_code=404, detail="Inspection not found")
    generator = ReportGenerator()
    if format == "pdf":
        try:
            pdf = generator.render_pdf(inspection)
        except RuntimeError as exc:
            raise HTTPException(status_code=501, detail=str(exc)) from exc
        return Response(pdf, media_type="application/pdf")
    return Response(generator.render_html(inspection), media_type="text/html")

