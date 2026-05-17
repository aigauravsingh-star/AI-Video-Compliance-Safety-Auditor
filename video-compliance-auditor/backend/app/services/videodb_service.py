import hashlib
import logging
from app.core import get_settings
from app.services.video_service import EvidenceClipResult, VideoMoment, VideoService


logger = logging.getLogger(__name__)


class VideoDBService(VideoService):
    def __init__(self) -> None:
        self.settings = get_settings()
        self._conn = None
        self._collection = None

    def _collection_client(self):
        if self.settings.use_mock_video:
            return None
        if self._collection is None:
            if not self.settings.videodb_api_key:
                raise RuntimeError("VIDEODB_API_KEY is required when USE_MOCK_VIDEO=false.")
            import videodb

            self._conn = videodb.connect(api_key=self.settings.videodb_api_key)
            self._collection = (
                self._conn.get_collection(self.settings.videodb_collection_id)
                if self.settings.videodb_collection_id
                else self._conn.get_collection()
            )
        return self._collection

    def upload_video(self, *, file_path: str | None = None, url: str | None = None) -> str:
        if not file_path and not url:
            raise ValueError("file_path or url is required")
        if self.settings.use_mock_video:
            raw = url or file_path or "mock-video"
            return f"mock-video-{hashlib.sha1(raw.encode()).hexdigest()[:10]}"
        collection = self._collection_client()
        # VideoDB docs show coll.upload(url="...") and coll.upload(file_path="./video.mp4").
        video = collection.upload(url=url) if url else collection.upload(file_path=file_path)
        return video.id

    def create_visual_index(self, *, video_id: str, prompt: str) -> str:
        if self.settings.use_mock_video:
            return f"mock-scene-index-{video_id[-8:]}"
        collection = self._collection_client()
        video = collection.get_video(video_id=video_id)
        # Spoken-word indexing enables multimodal (audio+visual) search, useful for SOP mentions and narrated walkthroughs.
        # See VideoDB docs for `index_spoken_words()` and multimodal `search()`.
        try:
            video.index_spoken_words()
        except Exception as exc:
            logger.info("VideoDB spoken-word indexing skipped for video_id=%s: %s", video_id, exc)
        # TODO: Confirm index_scenes kwargs for your installed VideoDB SDK version.
        return video.index_scenes(prompt=prompt, name="safety_compliance_scene_index")

    def search_moments(self, *, video_id: str, index_id: str | None, query: str, limit: int = 5) -> list[VideoMoment]:
        if self.settings.use_mock_video:
            seed = int(hashlib.sha1(f"{video_id}:{query}".encode()).hexdigest()[:4], 16)
            base = 30 + (seed % 260)
            return [
                VideoMoment(
                    timestamp=float(base + i * 18),
                    start=float(max(0, base + i * 18 - 2)),
                    end=float(base + i * 18 + 4),
                    text=f"Mock candidate scene for query: {query}",
                    confidence=max(0.62, 0.9 - i * 0.08),
                    frame_url=None,
                )
                for i in range(min(limit, 3))
            ]
        from videodb import IndexType

        collection = self._collection_client()
        video = collection.get_video(video_id=video_id)
        try:
            results = video.search(query=query, index_type=IndexType.scene, index_id=index_id)
        except Exception as exc:
            if "No results found" in str(exc):
                logger.info("VideoDB returned no scene-search results for query=%s video_id=%s", query, video_id)
                return []
            raise
        shots = results.get_shots() if hasattr(results, "get_shots") else getattr(results, "shots", [])
        if not shots:
            # Fallback: multimodal search across available indexes (scene + spoken_word).
            try:
                results = video.search(query=query)
                shots = results.get_shots() if hasattr(results, "get_shots") else getattr(results, "shots", [])
            except Exception as exc:
                if "No results found" in str(exc):
                    return []
                raise
        shots = shots[:limit]
        moments: list[VideoMoment] = []
        for shot in shots:
            start = float(getattr(shot, "start", 0))
            end = float(getattr(shot, "end", start))
            moments.append(
                VideoMoment(
                    timestamp=(start + end) / 2,
                    start=start,
                    end=end,
                    text=getattr(shot, "text", None) or getattr(shot, "description", None),
                    confidence=getattr(shot, "score", None),
                    frame_url=getattr(shot, "thumbnail_url", None) or getattr(shot, "thumbnail", None),
                )
            )
        return moments

    def generate_evidence_clip(self, *, video_id: str, start: float, end: float) -> EvidenceClipResult:
        if self.settings.use_mock_video:
            return EvidenceClipResult(
                start=start,
                end=end,
                clip_url=f"https://example.com/mock-evidence/{video_id}?start={start:.0f}&end={end:.0f}",
                thumbnail_url=f"https://placehold.co/640x360?text=Evidence+{start:.0f}s",
            )
        collection = self._collection_client()
        video = collection.get_video(video_id=video_id)
        # VideoDB can generate a playable stream directly from timestamp intervals.
        clip_url = video.generate_stream([(start, end)])
        return EvidenceClipResult(start=start, end=end, clip_url=clip_url)
