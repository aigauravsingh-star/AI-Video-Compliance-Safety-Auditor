from pathlib import Path
from jinja2 import Environment, FileSystemLoader, select_autoescape
from app.models import Inspection


class ReportGenerator:
    def __init__(self) -> None:
        template_dir = Path(__file__).resolve().parents[1] / "templates"
        self.env = Environment(loader=FileSystemLoader(template_dir), autoescape=select_autoescape())

    def render_html(self, inspection: Inspection) -> str:
        failures_by_severity = {"critical": [], "high": [], "medium": [], "low": []}
        results_by_status = {"fail": [], "unknown": [], "pass": []}

        for result in getattr(inspection, "checklist_results", []) or []:
            results_by_status.setdefault(result.status, []).append(result)
            if result.status == "fail":
                failures_by_severity.setdefault(result.severity, []).append(result)

        return self.env.get_template("report.html").render(
            inspection=inspection,
            results_by_status=results_by_status,
            failures_by_severity=failures_by_severity,
        )

    def render_pdf(self, inspection: Inspection) -> bytes:
        html = self.render_html(inspection)
        try:
            from weasyprint import HTML
        except ImportError as exc:
            raise RuntimeError("PDF export requires WeasyPrint. Install backend requirements with PDF dependencies.") from exc
        return HTML(string=html).write_pdf()
