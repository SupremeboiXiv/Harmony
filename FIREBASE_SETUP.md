# Harmony Firebase setup

Harmony uses Firebase Authentication and Cloud Firestore. It does **not** use Firebase Storage.

## Enable Firebase services

1. In Firebase Console, add the Harmony Web app.
2. Enable **Authentication > Email/Password**.
3. Create a Cloud Firestore database.
4. Keep `localhost` in Authentication authorized domains and add the deployment domain later.
5. Ensure the Firebase web configuration in `src/firebase.js` is correct.
6. Deploy the rules:

```text
firebase use --add
firebase deploy --only firestore:rules
```

## Firestore data

- `users/{uid}`: anonymous alias and role.
- `counsellorApplications/{uid}`: official applicant details and approval status.
- `publicCounsellors/{uid}`: approved public counsellor profile.
- `availability/{slotId}`: booking windows.
- `bookings/{bookingId}`: student alias, counsellor, topic, and time.
- `humanConversations/{conversationId}`: participants, booking, and escalation status.
- `humanMessages/{messageId}`: text messages or local voice-note metadata.

Students do not enter a full name. Their Firestore profile receives a generated alias. Counsellor applicants provide an official name and HTU ID for approval.

## Voice notes

Firestore stores voice-note metadata only. Audio files are written to `server/data/voice-notes/` and returned through the authenticated Node.js conversation API. This avoids Firebase Storage and avoids Firestore’s document-size limit.

Local disk audio is suitable only for a single-machine project demonstration. A real multi-server deployment requires institutionally approved protected object storage.

## First administrator

1. Register the counselling lead normally.
2. In Firebase Console, open Firestore and edit that user’s `users/{uid}` document.
3. Set `role` to `admin`.

This manual bootstrap is required because users are not permitted to grant themselves administrator access. Afterward, the administrator panel can approve counsellors.

