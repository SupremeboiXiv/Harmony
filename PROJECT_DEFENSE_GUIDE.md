# Harmony Project Defense Guide

> **Current implementation note (August 2026):** Firebase Authentication manages identity and Cloud Firestore stores profiles, aliases, roles, availability, bookings, conversations, and message metadata. Firebase Storage is not used; voice-note audio remains on the local Node.js server. Use `CURRENT_SYSTEM_OVERVIEW.md` as the authoritative architecture summary.

## 1. The 30-Second Explanation

Harmony is a text-based mental-health support web application developed for the Ho Technical University community. A user can describe an emotional concern and receive a supportive response generated through the OpenAI Responses API. The backend applies a deterministic crisis-language check before ordinary AI generation and provides HTU and Ghana support contacts when necessary. The application also has Firebase-based account, counsellor verification, support-request, counsellor queue, and administrator approval features. Harmony is not a therapist or diagnostic tool; it is an early-support and referral system.

## 2. The Two-Minute Project Summary

The problem is that students may experience stress, anxiety, loneliness, grief, or other emotional difficulties but hesitate to approach a counsellor immediately because of stigma, uncertainty, limited office hours, or discomfort with face-to-face disclosure.

Our proposed solution is Harmony, a responsive text-based web application. React provides the user interface, and a Node.js server provides the API. When a user sends a message, the server first checks selected urgent-risk phrases. If the check matches, the normal AI path is skipped and the user receives a controlled response with safety questions and Ghana/HTU contacts. If it does not match, a smaller OpenAI request decides whether the message is mental-health support, casual conversation, or unrelated. Relevant messages then go to the main OpenAI model with recent conversation history and strict instructions. Firebase supplies authentication, Firestore, Storage, custom claims, and trusted administrator operations.

The main contribution is not training a new AI model. It is the integration of a pretrained conversational model into a university-focused, safety-aware architecture with explicit scope limits and human-support pathways.

## 3. Problem, Aim, and Objectives

### Problem

- Students may need an immediate, private-feeling way to begin discussing emotional concerns.
- Human services may not be immediately accessible.
- Static web pages do not provide contextual conversation.
- General AI tools are not automatically safe or institution-specific.

### Aim

To design and implement a web-based mental-health support chatbot that provides immediate, supportive text interaction and directs users toward appropriate human and emergency resources.

### Core Objectives

- Build a responsive text-chat interface.
- Integrate OpenAI for context-aware responses.
- Control the model through prompt engineering.
- Add deterministic urgent-risk handling.
- Restrict unrelated requests.
- Provide HTU and Ghana referral information.
- Add Firebase accounts and role-based access.
- Verify counsellor applicants through administrators.
- Support human-counsellor requests and queue assignment.
- Test the interface and production build.

## 4. What Was Actually Built

### Implemented

- Welcome and landing pages.
- Text-only AI chat.
- Conversation ID and recent message context.
- OpenAI Responses API integration.
- Separate OpenAI scope classification.
- Server-side urgent-phrase safety override.
- Out-of-scope redirection.
- Ghana emergency, Mental Health Authority, and HTU contacts.
- Student sign-up and sign-in scaffolding.
- Anonymous Firebase sign-in for guest persistence.
- Counsellor application and evidence upload.
- Protected administrator approval/rejection endpoints.
- Firebase custom claims for verified counsellors.
- Human-support request form.
- Counsellor support queue and transactional acceptance.
- Firestore and Storage security rules.
- Local development datastore.
- Responsive CSS.
- Automated welcome-interface test.
- Successful production build.

### Not Implemented

- Voice input.
- Speech recognition or Whisper.
- Text-to-speech or ElevenLabs.
- Qwen or Lumina.
- MongoDB.
- Express.js.
- Model training or fine-tuning.
- Diagnosis or treatment.
- Direct emergency-service contact.
- Completed live student-to-counsellor messaging.
- Native Android or iOS application.
- Clinical validation.

Be direct about these points during the defense. A clearly bounded working prototype is more credible than claiming features that are absent.

## 5. Technology Stack and Why It Was Chosen

| Technology | Use | Defense Explanation |
|---|---|---|
| React | Frontend interface | Component-based, responsive, and suitable for interactive chat state. |
| JavaScript | Frontend and backend language | One language across the stack simplified development. |
| CSS | Visual design | Provides responsive layout without another UI-framework dependency. |
| Node.js | Backend API and static server | Lightweight and integrates well with OpenAI and Firebase SDKs. |
| Node `http` module | HTTP server | The project does not need Express for its small set of routes. |
| OpenAI Responses API | AI generation and classification | Provides pretrained, context-aware language generation without training a model. |
| Prompt engineering | AI behaviour control | Defines role, tone, limitations, referrals, and prohibited behaviours. |
| Firebase Authentication | Identity | Supports email/password, anonymous users, ID tokens, and custom claims. |
| Cloud Firestore | Cloud data | Provides structured data and real-time listeners. |
| Firebase Storage | Evidence upload | Stores counsellor documents under protected paths. |
| Firebase Admin SDK | Trusted approvals | Verifies tokens and assigns roles only on the server. |
| JSON datastore | Local MVP data | Simple persistent development storage, but not suitable for sensitive production data. |
| Jest/React Testing Library | Testing | Verifies the interface from a user-oriented perspective. |

## 6. How a Chat Message Travels Through the System

Memorize this sequence:

1. The user types into the React chat form.
2. React checks that the message is not empty.
3. React sends JSON to `POST /api/chat`.
4. Node.js validates and trims the input.
5. The deterministic urgent-risk regular expression runs first.
6. If matched, the backend sends the fixed safety response without calling the normal response model.
7. Otherwise, OpenAI classifies the message as support, casual, or out of scope.
8. Out-of-scope messages receive a fixed redirection.
9. Support/casual messages are combined with the server prompt and recent history.
10. The OpenAI response model generates a concise reply.
11. The local MVP store records the messages.
12. React displays the response.
13. When Firebase is configured, conversation records are also written to Firestore.

The most important architectural point is: **safety checking happens before normal generative response creation**.

## 7. Why the System Is Hybrid

Harmony combines two approaches:

- **Deterministic rules:** used for selected urgent phrases and fixed out-of-scope behaviour.
- **Generative AI:** used for flexible ordinary conversation.

Pure rules are predictable but rigid. Pure generative AI is flexible but probabilistic. The hybrid approach gives ordinary conversation flexibility while giving important paths more control.

Do not say that the hybrid design guarantees safety. Say that it reduces certain risks and still requires professional review.

## 8. The Prompt Engineering

The server instructions tell Harmony to:

- provide supportive mental-health conversation;
- use a warm, concise, non-judgmental tone;
- ask gentle follow-up questions;
- avoid diagnosis;
- avoid medication instructions;
- avoid pretending to be a therapist;
- avoid claiming human feelings;
- avoid promising confidentiality;
- remain focused on emotional support;
- encourage HTU counselling support when appropriate; and
- provide emergency guidance when immediate danger is possible.

Prompt engineering is not model training. It supplies instructions at request time. The underlying model weights are not changed.

## 9. Safety Mechanism

### What the code does

The backend has a case-insensitive regular expression that looks for selected phrases such as statements about suicide, wanting to die, ending one’s life, or self-harm. It runs before normal AI generation.

When triggered, the response asks about immediate danger and a plan, encourages a trusted person or HTU support when it is safe to wait, and gives:

- HTU university switchboard: 030 290 5009;
- Ghana emergency services: 112; and
- Ghana Mental Health Authority: 0800 678 678.

### What the code cannot do

- It cannot detect every possible expression of risk.
- It cannot perform a clinical risk assessment.
- It cannot contact emergency services.
- It cannot know the user’s physical location.
- It cannot guarantee that the user will follow the guidance.

### Strong defense answer

> We deliberately placed the deterministic check on the server before ordinary AI generation. That gives selected high-risk phrases a consistent response and prevents the language model from freely improvising in those matched cases. We recognize that keyword detection is incomplete, so professional review and broader contextual safety evaluation are required before deployment.

## 10. Firebase and Role-Based Access

### Student

A student registers with email, password, and display name. Firebase Authentication creates the identity, and Firestore stores the student profile.

### Counsellor Applicant

The applicant provides an HTU ID and an image or PDF. Storage rules restrict type and size. Firestore stores a pending application.

### Administrator

The administrator signs in and receives a Firebase ID token. The backend verifies the token. Approval happens only on the trusted server through Firebase Admin.

### Verified Counsellor

Approval adds:

```json
{
  "role": "counsellor",
  "counsellorVerified": true
}
```

Firestore rules and the interface use these claims to control counsellor access.

### Why approval is not done in React

Browser code is controlled by the user and cannot be trusted with privileged role assignment. The Firebase Admin SDK must remain on the server because it can create or change authorization claims.

## 11. Database Explanation

Main Firestore entities:

- `users`: student profiles.
- `counsellorApplications`: applicant details and review status.
- `conversations`: ownership, assignment, status, and urgency marker.
- `messages`: append-only subcollection under each conversation.
- `supportRequests`: requests waiting for a verified counsellor.

Firebase Storage contains counsellor evidence at a path associated with the applicant’s user ID.

The local JSON database contains demo therapists, local API messages, support requests, and safety-event records. State clearly that it is development-only.

## 12. Main Interfaces to Demonstrate

Suggested defense demonstration order:

1. Welcome screen.
2. Home page and the two support choices.
3. AI chat with an ordinary stress statement.
4. Out-of-scope question to show redirection.
5. Safety phrase demonstration only if your department has approved an appropriate test script.
6. Human-support request form.
7. Sign-up screen and counsellor verification fields.
8. Counsellor workspace.
9. Administrator review screen.

Never improvise realistic crisis content with an audience member. Use an agreed test phrase and explain that it is a controlled software test.

## 13. Testing Performed

Current confirmed tests:

- One React Testing Library test checks the welcome interface.
- `npm test -- --watchAll=false` passes.
- `npm run build` completes successfully.
- The production build includes compilation and ESLint checking.
- Main workflows have been inspected manually.

Be honest that automated coverage is currently limited. Explain the next tests you would add:

- API unit and integration tests;
- safety-rule tests;
- Firebase emulator and security-rule tests;
- role/authorization tests;
- end-to-end browser tests;
- accessibility tests;
- load tests;
- security review;
- usability testing; and
- independent clinical-safety review.

## 14. Likely Defense Questions and Answers

### Q1. Why did you choose this project?

University students may face emotional difficulties but hesitate to begin a formal counselling process. Harmony explores whether a carefully limited conversational interface can provide an accessible first step and guide users to human help.

### Q2. Is Harmony a therapist?

No. It is a supportive conversational and referral tool. It does not diagnose, prescribe treatment, provide emergency intervention, or replace qualified care.

### Q3. Did you train your own model?

No. We integrated pretrained OpenAI models through the Responses API. Our work focused on system design, prompt engineering, safety handling, context management, authentication, data flows, and user experience.

### Q4. Which model are you using?

The model names are environment-configurable. The current code defaults the main response setting to `gpt-5.6-terra` and the scope-classification setting to `gpt-5.6-luna`. Because they are environment settings, deployment can choose an appropriate supported model without changing the application logic.

### Q5. Why use two AI calls?

The first call classifies whether the message belongs in the system’s support scope. Only support or brief casual messages proceed to the main conversational response. This reduces unrelated use and keeps Harmony focused.

### Q6. What happens if OpenAI is unavailable?

The frontend catches the failure and shows a connection fallback with emergency information. The deterministic urgent-language override is server-side, but the server itself must still be reachable.

### Q7. Why not rely entirely on OpenAI safety?

The application needs predictable control over selected critical phrases. A deterministic pre-check provides a consistent response for those matches and avoids relying entirely on probabilistic model behaviour.

### Q8. Is the safety mechanism complete?

No. It is a prototype safeguard with known limitations. Indirect, contextual, misspelled, or culturally specific risk language may be missed. Production deployment requires professional review, broader testing, and operational escalation procedures.

### Q9. Why Firebase?

Firebase provides authentication, token-based identity, custom role claims, a real-time document database, protected file storage, and an Admin SDK. These services match the student, counsellor, and administrator workflows.

### Q10. Why do you also have a JSON database?

It provides simple persistent data for local MVP development and demonstration. It is not proposed as the final store for sensitive production data.

### Q11. Why did you remove speech?

Speech was part of an earlier concept, but it was removed from the implemented scope to concentrate on a stable text-based system, AI integration, safety, and role workflows. Speech would introduce additional privacy, transcription, latency, accessibility, and consent requirements.

### Q12. What makes Harmony different from ChatGPT?

Harmony is a constrained application with HTU-specific purpose, server-side instructions, scope classification, a deterministic urgent-language override, local referral information, account roles, counsellor verification, and a human-support workflow. It is not merely an unrestricted general chat interface.

### Q13. How do you protect counsellor roles?

An applicant cannot approve themselves in browser code. A protected Node.js endpoint verifies an administrator’s Firebase token, updates the application, and uses Firebase Admin to assign custom claims.

### Q14. How is privacy handled?

Secrets remain in server environment variables, Firestore and Storage use access rules, messages have ownership controls, verification documents use protected user paths, and administrative routes verify tokens. For real deployment, we would also require consent, retention and deletion policies, encryption review, audit controls, and institutional governance.

### Q15. Is the system confidential?

We should not promise absolute confidentiality. The design restricts access, but any cloud-connected system has operational and security considerations. The correct description is access-controlled and designed with privacy protections, subject to the final institutional policy.

### Q16. Can the chatbot call an ambulance?

No. It displays public contacts and tells the user to call 112 in immediate danger. It is not connected to emergency services and must not claim that it has contacted anyone.

### Q17. What development methodology did you use?

An iterative prototyping approach: interface prototype, local API, AI integration, safety layer, Firebase scaffolding, role workflows, testing, and refinement. Each stage produced a testable part of the system.

### Q18. What are the project’s greatest strengths?

- Clear institutional focus.
- Working full-stack integration.
- Hybrid deterministic and generative architecture.
- Server-side role assignment.
- Explicit limitations and human referral.
- Responsive and approachable interface.

### Q19. What are its greatest limitations?

- Keyword-based urgent detection is incomplete.
- Current automated test coverage is small.
- Some development data remains in JSON storage.
- Real-time human counselling is incomplete.
- It requires internet, OpenAI, and Firebase.
- It has not been clinically validated.

### Q20. What would you do next?

Complete authenticated student-to-counsellor messaging, migrate all sensitive data to approved managed storage, add comprehensive automated tests, conduct accessibility and security reviews, obtain professional clinical-safety review, establish privacy and retention policies, verify direct campus contacts, and perform an ethically approved usability study.

## 15. Difficult Questions You Should Not Avoid

### “How can you claim it is safe?”

Do not claim absolute safety. Say:

> We designed specific risk-reduction measures, including server-side scope limits, deterministic handling for selected urgent phrases, clear disclaimers, and human referral. These measures do not make the system clinically validated or risk-free. Further expert review is part of the deployment requirement.

### “What if the AI gives harmful advice?”

> The system prompt prohibits diagnosis, medication instructions, and professional claims, and selected urgent statements bypass ordinary generation. We also recognize that prompt controls are not guarantees, which is why systematic testing, monitoring, and professional oversight are necessary.

### “Why store mental-health conversations?”

> Conversation storage supports continuity and authorized human support, but it also creates privacy risk. A production version should minimize stored data, obtain informed consent, define retention and deletion, encrypt appropriately, restrict access, and avoid storing unnecessary content.

### “Are the therapists shown real?”

> The current local therapist records are demonstration data. A production deployment must use only verified HTU-approved professionals and remove demo identities.

## 16. Live Demonstration Checklist

Before the defense:

- Ensure `.env` exists and the OpenAI key is valid.
- If demonstrating accounts, configure all Firebase browser values.
- If demonstrating administrator approval, configure Firebase Admin.
- Run `npm test -- --watchAll=false`.
- Run `npm run build`.
- Start with `npm start`.
- Confirm `http://localhost:3000` opens.
- Confirm `http://localhost:4000/api/health` responds.
- Prepare one ordinary support message.
- Prepare one unrelated message.
- Prepare an approved safety test phrase.
- Keep screenshots available in case the internet fails.
- Never reveal `.env`, API keys, or service-account JSON during screen sharing.

## 17. Suggested Presentation Structure

For a 10–15 minute presentation:

1. **Title and team – 30 seconds**
2. **Background and problem – 1 minute**
3. **Aim and objectives – 1 minute**
4. **Related systems and research gap – 1 minute**
5. **Architecture and technology stack – 2 minutes**
6. **Message and safety flow – 2 minutes**
7. **Database and roles – 1 minute**
8. **Live demonstration – 3 minutes**
9. **Testing, limitations, and future work – 2 minutes**
10. **Conclusion – 30 seconds**

## 18. Final Defense Statement

> Harmony demonstrates a responsible direction for university-focused conversational AI. Its purpose is not to automate therapy, but to provide an accessible first conversation, recognize selected urgent language consistently, and make the path to human support clearer. The project’s technical value lies in its full-stack integration of React, Node.js, OpenAI, and Firebase, while its ethical value lies in stating the system’s limits and keeping qualified people central to care.
