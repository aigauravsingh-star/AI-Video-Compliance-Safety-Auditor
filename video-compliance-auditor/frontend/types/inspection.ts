export type Severity = "critical" | "high" | "medium" | "low";

export type EvidenceClip = {
  id: number;
  start_seconds: number;
  end_seconds: number;
  clip_url: string;
  thumbnail_url?: string | null;
};

export type Finding = {
  id: number;
  checklist_item_id: string;
  title: string;
  severity: Severity;
  confidence: number;
  timestamp_seconds: number;
  description: string;
  evidence_description: string;
  recommended_fix: string;
  needs_human_review: boolean;
  evidence_clips: EvidenceClip[];
};

export type ChecklistResultStatus = "pass" | "fail" | "unknown";

export type ChecklistResult = {
  id: number;
  checklist_item_id: string;
  title: string;
  status: ChecklistResultStatus;
  severity: string;
  confidence: number;
  timestamp_seconds?: number | null;
  description: string;
  evidence_description: string;
  recommended_fix: string;
  needs_human_review: boolean;
  evidence_clip_url?: string | null;
  evidence_thumbnail_url?: string | null;
};

export type Inspection = {
  id: number;
  site_name: string;
  industry_type: string;
  facility_subtype?: string | null;
  country?: string | null;
  sop_source?: string | null;
  sop_url?: string | null;
  inspection_type: string;
  source_type: string;
  video_source?: string | null;
  videodb_video_id?: string | null;
  visual_index_id?: string | null;
  status: string;
  progress_step: string;
  risk_score: number;
  disclaimer: string;
  error_message?: string | null;
  created_at: string;
  updated_at: string;
  findings: Finding[];
  checklist_results?: ChecklistResult[];
};
