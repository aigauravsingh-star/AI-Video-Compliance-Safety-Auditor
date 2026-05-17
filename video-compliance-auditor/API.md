# API Documentation

All responses are VideoDB-assisted pre-audit data requiring human verification. The platform is not a legal certification system.

## `POST /api/inspections`

Creates an inspection and starts background processing.

Content type: `multipart/form-data`

Fields:

- `site_name` string, required
- `industry_type` string, required
- `inspection_type` string, required
- `youtube_url` string, optional
- `video_file` file, optional

Provide exactly one of `youtube_url` or `video_file`.

Example:

```bash
curl -X POST http://localhost:8000/api/inspections \
  -F "site_name=North Dock Warehouse" \
  -F "industry_type=Warehouse" \
  -F "inspection_type=Fire safety walkthrough" \
  -F "youtube_url=https://youtube.com/watch?v=example"
```

## `GET /api/inspections`

Lists inspections with status and risk score.

## `GET /api/inspections/{id}`

Returns inspection details, findings, evidence clips, timestamps, recommendations, and risk score.

## `GET /api/reports/{id}`

Returns a printable HTML report.

Query parameters:

- `format=html` default
- `format=pdf` returns PDF when WeasyPrint runtime dependencies are available

## Status Values

- `queued`
- `processing`
- `completed`
- `failed`

## Progress Steps

- `queued`
- `uploading`
- `indexing`
- `analyzing`
- `generating_report`
- `completed`
- `failed`

## `GET /api/system/status`

Returns the currently active providers.

For the hackathon VideoDB-only flow, expect:

```json
{
  "video_provider": "videodb",
  "analysis_mode": "videodb_only",
  "analysis_provider": "videodb",
  "using_real_videodb": true
}
```
