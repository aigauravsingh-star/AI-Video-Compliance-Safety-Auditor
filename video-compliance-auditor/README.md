# AI Video Compliance & Safety Auditor

Production-quality MVP for AI-assisted warehouse, factory, and fire-safety walkthrough video review.

Every output is presented as:

> AI-assisted pre-audit report. Requires human verification. Not a legal certification.

## What It Does

1. Accepts uploaded video files or YouTube links.
2. Uploads the video to VideoDB through a `VideoService` adapter.
3. Creates a visual scene index.
4. Searches only for candidate compliance moments.
5. Converts VideoDB scene-search candidates into pre-audit findings with severity, confidence, timestamps, and human-review flags.
6. Generates findings with timestamps, severity, confidence, risk score, recommendations, and evidence clip URLs.
7. Displays a dashboard and printable report with optional PDF export.

## MVP Checklist

- Emergency exit blocked
- Fire extinguisher blocked or missing
- Electrical panel blocked
- Aisle blocked
- Unsafe stacking or clutter

## Architecture

```text
video-compliance-auditor/
  backend/
    app/
      api/          FastAPI routes
      agents/       inspection AI pipeline
      models/       SQLAlchemy models
      schemas/      Pydantic schemas
      services/     VideoDB adapter, reports, checklist rules
      templates/    printable HTML report
      seed/         schema and mock inspection JSON
  frontend/
    app/            Next.js App Router pages
    components/     UI and dashboard components
    lib/            API client and utilities
    types/          TypeScript contracts
```

## Local Setup

Copy environment files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

VideoDB-only hackathon mode:

```env
VIDEODB_API_KEY=...
USE_MOCK_VIDEO=false
ANALYSIS_MODE=videodb_only
```

Local demo mode without VideoDB:

```env
USE_MOCK_VIDEO=true
ANALYSIS_MODE=videodb_only
```

OpenAI is optional. If you want a second-pass verifier later, set `ANALYSIS_MODE=openai_verified`, configure `OPENAI_API_KEY`, and set `USE_MOCK_AI=false`.

The dashboard shows a mode banner. For a hackathon demo, make sure it says `VideoDB analysis mode`, not `Demo mock video mode`.

## Docker

```bash
docker compose up --build
```

Then open:

- Frontend: `http://localhost:3000`
- Backend health: `http://localhost:8000/health`
- OpenAPI: `http://localhost:8000/docs`

## Backend Development

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## Frontend Development

```bash
cd frontend
npm install
npm run dev
```

## Integration Notes

The VideoDB adapter follows the current documented SDK shape:

- `coll.upload(url="...")` or `coll.upload(file_path="./video.mp4")`
- `video.index_scenes(prompt="...")`
- `video.search(query="...", index_type=IndexType.scene, index_id=index_id)`

Evidence clip generation is isolated in `backend/app/services/videodb_service.py` and uses VideoDB timestamp streams.

## Risk Scoring

Score starts at `100`.

- `critical`: `-20`
- `high`: `-10`
- `medium`: `-5`
- `low`: `-2`

Minimum score is `0`.

## Reports

`GET /api/reports/{id}` returns printable HTML.

`GET /api/reports/{id}?format=pdf` returns a PDF if WeasyPrint is installed and available in the runtime image.

## Not Included

- Billing
- Authentication
- Multi-tenant SaaS
- Live CCTV monitoring
- RTSP streams
- WhatsApp alerts
- Mobile app
