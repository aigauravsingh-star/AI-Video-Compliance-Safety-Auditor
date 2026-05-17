from typing import Literal
from pydantic import BaseModel, Field


Severity = Literal["critical", "high", "medium", "low"]


class VisionFinding(BaseModel):
    violation_detected: bool
    severity: Severity
    confidence: float = Field(ge=0.0, le=1.0)
    description: str
    evidence_description: str
    recommended_fix: str
    needs_human_review: bool

