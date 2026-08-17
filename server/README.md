# Harmony local API

The API combines OpenAI mental-health support with the local HTU counselling demonstration workflow.

## Current architecture

- Firebase Authentication creates and signs in users.
- The Node.js API verifies Firebase ID tokens through Google Identity Toolkit.
- Cloud Firestore stores profiles, roles, slots, bookings, conversations, and message metadata.
- `server/data/db.json` remains only for AI development history and safety-event records.
- Voice-note audio is stored in the local `server/data/voice-notes/` directory.
- OpenAI Responses API generates ordinary Harmony responses.
- A deterministic urgent-language check runs before ordinary AI generation.

Firebase Storage, Firebase Admin SDK, speech-to-text, and text-to-speech are not used.

## Roles

- Guest: may use Harmony AI chat without an account.
- Student: receives a random alias and may book and message counsellors.
- Applicant: awaits HTU counselling-lead approval.
- Counsellor: publishes availability, receives bookings, messages students, and may escalate.
- Senior counsellor: may receive escalated cases.
- Admin: approves or rejects counsellor applicants.

## Routes

Public routes:

- `GET /api/health`
- `GET /api/config`
- `GET /api/therapists`
- `POST /api/chat`

Authenticated routes:

- `POST /api/profile/sync`
- `GET /api/me`
- `GET|POST /api/bookings`
- `GET /api/conversations`
- `GET|POST /api/conversations/{id}/messages`
- `POST /api/counsellor/availability`
- `POST /api/conversations/{id}/escalate`
- `GET /api/admin/counsellor-applications`
- `POST /api/admin/counsellor-applications/{id}/approve`
- `POST /api/admin/counsellor-applications/{id}/reject`

## Local run

Run `npm start` and open `http://localhost:3000`. For a production-like local run, use `npm run build`, then `npm run serve`, and open `http://localhost:4000`.

Local disk voice-note storage is for project demonstration only. Do not use it for real patient data.
