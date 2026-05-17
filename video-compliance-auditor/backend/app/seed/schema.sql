CREATE TABLE inspections (
  id SERIAL PRIMARY KEY,
  site_name VARCHAR(255) NOT NULL,
  industry_type VARCHAR(120) NOT NULL,
  inspection_type VARCHAR(120) NOT NULL,
  source_type VARCHAR(40) NOT NULL,
  video_source TEXT,
  videodb_video_id VARCHAR(255),
  visual_index_id VARCHAR(255),
  status VARCHAR(40) NOT NULL DEFAULT 'queued',
  progress_step VARCHAR(80) NOT NULL DEFAULT 'queued',
  risk_score INTEGER NOT NULL DEFAULT 100,
  disclaimer TEXT NOT NULL DEFAULT 'AI-assisted pre-audit report. Requires human verification. Not a legal certification.',
  error_message TEXT,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL
);

CREATE TABLE findings (
  id SERIAL PRIMARY KEY,
  inspection_id INTEGER NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  checklist_item_id VARCHAR(120) NOT NULL,
  title VARCHAR(255) NOT NULL,
  severity VARCHAR(30) NOT NULL,
  confidence DOUBLE PRECISION NOT NULL,
  timestamp_seconds DOUBLE PRECISION NOT NULL,
  description TEXT NOT NULL,
  evidence_description TEXT NOT NULL,
  recommended_fix TEXT NOT NULL,
  needs_human_review BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP NOT NULL
);

CREATE TABLE evidence_clips (
  id SERIAL PRIMARY KEY,
  finding_id INTEGER NOT NULL REFERENCES findings(id) ON DELETE CASCADE,
  start_seconds DOUBLE PRECISION NOT NULL,
  end_seconds DOUBLE PRECISION NOT NULL,
  clip_url TEXT NOT NULL,
  thumbnail_url TEXT,
  created_at TIMESTAMP NOT NULL
);

CREATE TABLE checklist_templates (
  id VARCHAR(120) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  severity_if_failed VARCHAR(30) NOT NULL,
  search_queries TEXT NOT NULL,
  recommended_fix TEXT NOT NULL
);

