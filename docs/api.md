# EchoSense REST API

All `/api/*` endpoints (except `/api/health`) require a valid Supabase JWT in the `Authorization: Bearer <token>` header.

## Endpoints

- `GET /api/health` — Health check
- `GET /api/profile`, `PUT /api/profile` — User profile
- `GET /api/sounds`, `POST /api/sounds`, `GET /api/sounds/<id>`, `PUT /api/sounds/<id>`, `DELETE /api/sounds/<id>` — Sound profiles
- `GET /api/sounds/<id>/samples`, `POST /api/sounds/<id>/samples`, `DELETE /api/samples/<id>` — Audio samples
- `POST /api/sounds/<id>/enrollment`, `GET /api/sounds/<id>/enrollment-status` — ML enrollment status
- `GET /api/actions`, `POST /api/actions`, `PUT /api/actions/<id>`, `DELETE /api/actions/<id>` — Action configurations
- `GET /api/detections` — Detection event history
- `GET /api/devices`, `POST /api/devices/register`, `POST /api/devices/heartbeat`, `GET /api/devices/<id>/status` — Desktop agent devices
- `GET /api/preferences`, `PUT /api/preferences` — User preferences

