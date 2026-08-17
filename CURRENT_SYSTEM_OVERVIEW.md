# Harmony current system overview

## Product position

Harmony is presented as a student-built support platform working in support of the Ho Technical University Guidance and Counselling Centre. It is not an official emergency service, diagnostic tool, or replacement for professional care.

## Current stack

- React and CSS frontend
- Node.js HTTP API
- OpenAI Responses API for Harmony AI chat
- Firebase Authentication for accounts and sessions
- Google Identity Toolkit for backend Firebase-token verification
- Cloud Firestore for profiles, roles, availability, bookings, conversations, and message metadata
- Browser MediaRecorder for voice notes

Firebase Storage, Firebase Admin SDK, Whisper, and text-to-speech are not used.

## Privacy model

- Guests may use AI chat without registration.
- Student registration does not ask for a full name.
- The local server generates a random alias such as `Quiet River 428`.
- Counsellors see that alias in bookings and conversations.
- Firebase keeps the email needed for authentication; the local student record does not persist the email.
- Counsellor applicants must provide an official name and HTU ID for approval.

“Anonymous to the counsellor” does not mean technically untraceable: Firebase still links the account to an email, and authorized system administrators may need controlled access for safety, abuse, or legal reasons. This distinction should be stated during the project defense.

## User workflows

### Guest

1. Enters Harmony without an account.
2. Uses the AI support chat.
3. Sees HTU and Ghana safety contacts.

### Student

1. Registers with email and password.
2. Receives a random Harmony alias.
3. Views approved counsellors and their open time slots.
4. Books a session anonymously.
5. Opens a WhatsApp-style conversation.
6. Sends text or short voice-note messages.

### Counsellor applicant

1. Registers as HTU counselling staff or student counsellor.
2. Supplies official name and HTU ID.
3. Waits for counselling-lead approval.

### Approved counsellor

1. Publishes future availability slots.
2. Receives bookings and anonymous student messages.
3. Responds by text or voice note.
4. A student counsellor may escalate a case to a senior counsellor.

### Counselling lead/admin

1. Signs in using an email listed in `HTU_ADMIN_EMAILS`.
2. Reviews pending applicants against HTU records.
3. Rejects them or approves them as student/senior counsellors.

## Demonstration limitation

Firestore holds the structured application records. Voice-note bytes remain on the local Node.js server because Firebase Storage is not used. Before real use, add institutionally approved protected audio storage, retention/deletion policies, audit logs, backups, rate limits, notification delivery, consent records, and formal HTU clinical/security approval.
