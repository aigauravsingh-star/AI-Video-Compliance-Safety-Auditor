from pydantic import BaseModel, Field


class QARequest(BaseModel):
    question: str = Field(min_length=3, max_length=500)


class QAEvidenceMoment(BaseModel):
    timestamp_seconds: float
    confidence: float | None = None
    text: str | None = None
    clip_url: str | None = None
    thumbnail_url: str | None = None


class QAResponse(BaseModel):
    answer: str
    moments: list[QAEvidenceMoment]
    needs_human_review: bool = True
