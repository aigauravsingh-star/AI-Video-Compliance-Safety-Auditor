import json
from app.core import get_settings
from app.schemas.ai import VisionFinding
from app.services.checklist_templates import CHECKLIST_TEMPLATES
from app.services.video_service import VideoMoment, VideoService


SEVERITY_DEDUCTIONS = {"critical": 20, "high": 10, "medium": 5, "low": 2}


class InspectionAgent:
    def __init__(self, video_service: VideoService) -> None:
        self.video_service = video_service
        self.settings = get_settings()

    def analyze(self, *, video_id: str, index_id: str) -> tuple[list[dict], int]:
        results: list[dict] = []
        for item in CHECKLIST_TEMPLATES:
            negative_candidates = self._search_candidates(video_id=video_id, index_id=index_id, item=item, mode="negative")
            positive_candidates = self._search_candidates(video_id=video_id, index_id=index_id, item=item, mode="positive")

            if negative_candidates:
                moment = self._best_moment(negative_candidates)
                verified = self._analyze_moment(item=item, moment=moment)
                status = "fail"
            elif positive_candidates:
                moment = self._best_moment(positive_candidates)
                verified = self._pass_finding(item=item, moment=moment)
                status = "pass"
            else:
                moment = None
                verified = self._unknown_finding(item=item)
                status = "unknown"

            clip = None
            timestamp_seconds = None
            if moment is not None:
                timestamp_seconds = moment.timestamp
                start = max(0.0, moment.timestamp - self.settings.evidence_clip_padding_before)
                end = moment.timestamp + self.settings.evidence_clip_padding_after
                clip = self.video_service.generate_evidence_clip(video_id=video_id, start=start, end=end)

            results.append(
                {
                    "checklist_item_id": item["id"],
                    "title": item["title"],
                    "status": status,
                    "severity": verified.severity,
                    "confidence": verified.confidence,
                    "timestamp_seconds": timestamp_seconds,
                    "description": verified.description,
                    "evidence_description": verified.evidence_description,
                    "recommended_fix": verified.recommended_fix or item["recommended_fix"],
                    "needs_human_review": verified.needs_human_review,
                    "evidence_thumbnail_url": moment.frame_url if moment else None,
                    "evidence_clip": clip,
                }
            )
        return results, self._risk_score(results)

    def _search_candidates(self, *, video_id: str, index_id: str, item: dict, mode: str) -> list[VideoMoment]:
        all_moments: list[VideoMoment] = []
        queries = item["search_queries"] if mode == "negative" else item.get("positive_search_queries", [])
        for query in queries:
            all_moments.extend(
                self.video_service.search_moments(video_id=video_id, index_id=index_id, query=query, limit=4)
            )
        return self._deduplicate(all_moments)

    def _deduplicate(self, moments: list[VideoMoment], threshold_seconds: float = 12.0) -> list[VideoMoment]:
        ordered = sorted(moments, key=lambda moment: moment.timestamp)
        deduped: list[VideoMoment] = []
        for moment in ordered:
            if not deduped or abs(moment.timestamp - deduped[-1].timestamp) > threshold_seconds:
                deduped.append(moment)
        return deduped[:6]

    def _best_moment(self, moments: list[VideoMoment]) -> VideoMoment:
        def score(moment: VideoMoment) -> float:
            return float(moment.confidence or 0.0)

        return sorted(moments, key=score, reverse=True)[0]

    def _analyze_moment(self, *, item: dict, moment: VideoMoment) -> VisionFinding:
        if self.settings.analysis_mode == "videodb_only":
            return self._videodb_only_finding(item=item, moment=moment)
        return self._openai_verify_moment(item=item, moment=moment)

    def _videodb_only_finding(self, *, item: dict, moment: VideoMoment) -> VisionFinding:
        confidence = min(0.95, max(0.55, moment.confidence or 0.72))
        text = moment.text or f"VideoDB returned a visual scene candidate near {moment.timestamp:.0f}s."
        return VisionFinding(
            violation_detected=confidence >= 0.55,
            severity=item["severity_if_failed"],
            confidence=confidence,
            description=f"VideoDB visual search matched a potential {item['title'].lower()} near {moment.timestamp:.0f}s.",
            evidence_description=text,
            recommended_fix=item["recommended_fix"],
            needs_human_review=True,
        )

    def _pass_finding(self, *, item: dict, moment: VideoMoment) -> VisionFinding:
        confidence = min(0.92, max(0.5, moment.confidence or 0.65))
        text = moment.text or f"VideoDB returned a positive scene candidate near {moment.timestamp:.0f}s."
        return VisionFinding(
            violation_detected=False,
            severity="low",
            confidence=confidence,
            description=f"VideoDB visual search found evidence consistent with '{item['title']}' being clear/accessible near {moment.timestamp:.0f}s.",
            evidence_description=text,
            recommended_fix="No corrective action detected for this checklist item. Continue routine checks.",
            needs_human_review=True,
        )

    def _unknown_finding(self, *, item: dict) -> VisionFinding:
        return VisionFinding(
            violation_detected=False,
            severity="low",
            confidence=0.0,
            description=f"No strong VideoDB search evidence found for '{item['title']}' (neither pass nor fail).",
            evidence_description="No candidate scenes returned from VideoDB for the configured search queries.",
            recommended_fix="Review the video manually for this checklist item or refine the VideoDB search queries.",
            needs_human_review=True,
        )

    def _openai_verify_moment(self, *, item: dict, moment: VideoMoment) -> VisionFinding:
        if self.settings.use_mock_ai:
            return self._videodb_only_finding(item=item, moment=moment)

        from openai import OpenAI

        if not self.settings.openai_api_key:
            raise RuntimeError("OPENAI_API_KEY is required when USE_MOCK_AI=false.")
        client = OpenAI(api_key=self.settings.openai_api_key)
        prompt = self._vision_prompt(item)
        content = [{"type": "input_text", "text": prompt}]
        if moment.frame_url:
            content.append({"type": "input_image", "image_url": moment.frame_url})
        else:
            content.append(
                {
                    "type": "input_text",
                    "text": "No frame URL was available from video search. Use the scene text only and mark human review if unclear.",
                }
            )
        response = client.responses.create(
            model=self.settings.openai_vision_model,
            input=[{"role": "user", "content": content}],
            text={
                "format": {
                    "type": "json_schema",
                    "name": "safety_vision_finding",
                    "strict": True,
                    "schema": VisionFinding.model_json_schema(),
                }
            },
        )
        return VisionFinding.model_validate(json.loads(response.output_text))

    def _vision_prompt(self, item: dict) -> str:
        return f"""You are a safety inspection assistant.

Analyze this warehouse/factory/fire-safety video moment.

Checklist item:
{json.dumps(item)}

Return ONLY valid JSON:

{{
  "violation_detected": true,
  "severity": "critical",
  "confidence": 0.0,
  "description": "",
  "evidence_description": "",
  "recommended_fix": "",
  "needs_human_review": false
}}

Rules:
- Do not invent objects not visible
- If unclear, set needs_human_review=true
- Focus only on visible evidence
- Do not claim legal compliance certification
"""

    def _risk_score(self, results: list[dict]) -> int:
        score = 100
        for result in results:
            if result["status"] == "fail":
                score -= SEVERITY_DEDUCTIONS.get(result["severity"], 0)
        return max(0, score)
