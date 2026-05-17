from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass(frozen=True)
class VideoMoment:
    timestamp: float
    start: float
    end: float
    text: str | None = None
    confidence: float | None = None
    frame_url: str | None = None


@dataclass(frozen=True)
class EvidenceClipResult:
    start: float
    end: float
    clip_url: str
    thumbnail_url: str | None = None


class VideoService(ABC):
    @abstractmethod
    def upload_video(self, *, file_path: str | None = None, url: str | None = None) -> str:
        raise NotImplementedError

    @abstractmethod
    def create_visual_index(self, *, video_id: str, prompt: str) -> str:
        raise NotImplementedError

    @abstractmethod
    def search_moments(self, *, video_id: str, index_id: str | None, query: str, limit: int = 5) -> list[VideoMoment]:
        raise NotImplementedError

    @abstractmethod
    def generate_evidence_clip(self, *, video_id: str, start: float, end: float) -> EvidenceClipResult:
        raise NotImplementedError

