# HARMONY: MENTAL HEALTH SUPPORT CHATBOT

## Final Year Project Documentation

**Institution:** Ho Technical University  
**Programme:** BTech Information and Communication Technology, Level 400  
**Project title:** Mental Health Chatbot (Harmony)  
**Prepared by:** Alao Sadick Kofi (0322080259); Denakpor Wisdom (0322080408); Philip Lotsu Korsi (0322080425)  
**Date:** August 2026

> **Ethical position.** Harmony is a student-built early-support and referral prototype. It is not a therapist, diagnostic instrument, emergency service, or replacement for a qualified counsellor. It must not be deployed for clinical use without institutional, clinical, privacy, and security approval.

# Chapter 1

## Introduction

### 1.1 Background of the Project

University students may experience stress from academic work, finances, relationships, family expectations, loneliness, grief, and uncertainty about the future. Although professional counselling is important, students may delay seeking it because of stigma, limited office hours, uncertainty about where to begin, or discomfort with face-to-face disclosure. A private digital first point of contact can reduce the difficulty of taking that first step.

Conversational Artificial Intelligence (AI) enables a user to communicate with a system in ordinary language. Earlier chatbots used fixed rules and predictable decision trees; contemporary large language models can generate more flexible replies from instructions and recent context. This flexibility is useful for supportive conversation but creates risks: a system can be wrong, too confident, culturally unsuitable, or unsafe. Digital tools must therefore complement rather than replace functioning human support systems (World Health Organization [WHO], 2019).

Harmony is a responsive web application designed for the Ho Technical University (HTU) context. It provides a calm text chat, supportive AI responses, Ghana/HTU safety information, sign-in, anonymous student aliases, counsellor discovery, booking, role-based human messaging, counsellor approval, and escalation. The system combines OpenAI's Responses API with deterministic safeguards. Selected urgent self-harm language is intercepted on the server before ordinary AI generation and receives a controlled emergency-support response.

### 1.2 Statement of the Problem

Students who need emotional support may not receive it promptly. Existing routes such as office visits, phone calls, or general web pages do not always provide a private, immediate, conversational way to articulate a concern. Conventional services also cannot be continuously available to every student.

General-purpose chatbots are not designed around HTU's referral pathway or student privacy needs. Conversely, rigid scripted systems can feel unresponsive when a user expresses a concern in unexpected words. There is a need for a system that offers supportive, non-diagnostic text interaction, keeps a clear boundary around what AI can do, detects selected urgent expressions, and makes the transition to verified human support practical.

### 1.3 Aim and Objectives of the Project

**Aim:** To design and implement a web-based, safety-aware mental-health support chatbot that provides immediate supportive conversation and clear pathways to human and emergency support.

**Objectives:**

1. Develop a responsive, accessible interface for AI and human-support conversations.
2. Integrate the OpenAI Responses API for context-aware, non-diagnostic replies.
3. Implement scope classification that redirects unrelated requests to the system's emotional-support purpose.
4. Implement deterministic detection and a controlled response for selected urgent self-harm language.
5. Provide HTU and Ghana emergency/support guidance in the user journey.
6. Implement Firebase email/password authentication and email verification.
7. Generate privacy-preserving student aliases rather than exposing a student's real name to counsellors.
8. Store profiles, applications, availability, bookings, AI-history metadata, and human conversations in Cloud Firestore.
9. Provide counsellor application, administrator review, availability publication, booking, messaging, voice-note demonstration, and escalation workflows.
10. Test core interfaces, API behaviour, and the production build.

### 1.4 Significance of the Project

Harmony is significant because it gives a student a low-pressure way to begin expressing a concern. It may encourage earlier help-seeking while making it clear that AI is support, not treatment. The human-support workflow gives the prototype practical value beyond a single chatbot screen: verified counsellors can publish slots, students can book anonymously, and authorised staff can communicate through a role-protected channel.

Academically, the project demonstrates full-stack web development, API integration, cloud authentication, database security rules, role-based access control, prompt engineering, responsive interface design, and safety-oriented system design. It is also a foundation for future HTU research on usability, adoption, ethical handoff, and culturally appropriate digital support.

### 1.5 Scope of the Project

The implemented scope includes a welcome and landing experience; guest and registered AI chat; OpenAI-generated responses; recent-message context; support/casual/out-of-scope classification; urgent-language override; Firebase Authentication; random student aliases; applicant approval; counsellor availability; booking; text and local demonstration voice-note messaging; escalation; administrator review; and Firestore security rules.

The project does not provide diagnosis, medication advice, therapy, video calls, direct emergency dispatch, speech-to-text, text-to-speech, Firebase Storage for voice notes, notifications, clinical monitoring, or a native mobile application. The local audio store and local JSON fallback are demonstration facilities only.

### 1.6 Limitation of the Project

The urgent-language rule is intentionally narrow and can miss indirect, ambiguous, misspelled, or culturally specific risk statements. AI output remains probabilistic and is not clinically validated. Normal chat requires internet connectivity and valid OpenAI configuration; cloud functions require Firebase configuration. Voice-note bytes are stored locally in the prototype, which is not suitable for sensitive real-world records. Current automated testing is limited, and the system has not undergone clinical trials, penetration testing, load testing, or formal HTU deployment approval.

### 1.7 Organisation of the Project

Chapter One introduces the problem and project boundaries. Chapter Two reviews relevant research and existing approaches. Chapter Three presents requirements, methodology, architecture, diagrams, and database design. Chapter Four explains implementation and testing. Chapter Five concludes the report and recommends future improvements. Appendices provide a plan, interface inventory, and user guide.

# Chapter 2

## Literature Review

### 2.1 Review of Related Works

ELIZA demonstrated early that users may attribute understanding to a text program even when it only transforms input using rules (Weizenbaum, 1966). Later rule-based wellbeing chatbots improved control and consistency but were limited by their predefined dialogue paths. Modern conversational agents use natural-language processing and large language models to create more flexible interactions. A broad integrative survey of mental-health conversational agents found a gap between computer-science work focused on model/response metrics and medical work focused on health outcomes, transparency, culture, and evaluation (Guntuku et al., 2024).

Evidence suggests that conversational-agent interventions may have potential benefits, but results must be interpreted carefully because interventions, populations, study quality, and outcome measures vary. He et al. (2023) reviewed randomised controlled trials and emphasised the need for sound evaluation. The design implication for Harmony is conservative: it does not claim therapeutic effectiveness. It provides supportive language, coping-oriented suggestions, human referral, and a clear crisis boundary.

WHO (2019) warns that digital interventions are not substitutes for functioning health systems. Harmony therefore routes users toward human counsellors and emergency services rather than presenting itself as independent clinical care. WHO's adolescent mental-health guidance further supports preventive and promotive approaches while recognising that serious needs require appropriate care pathways (WHO, 2020).

### 2.2 Review of Related Systems

Related systems include traditional university counselling portals, helpline websites, rule-based wellbeing chatbots, commercial AI chat assistants, and therapist-directory/booking systems.

#### 2.2.1 Features

Common features are registration, information pages, self-help resources, appointment requests, text interaction, mood prompts, referrals, and notification mechanisms. Advanced systems may include risk triage, clinician dashboards, session notes, and analytics. Harmony selects a focused subset: supportive chat, explicit safety response, anonymous aliasing, verified counsellor workflow, scheduling, and secure role-based messaging.

#### 2.2.2 Benefits

Digital systems offer availability outside office hours, lower perceived embarrassment, consistent access to information, and an opportunity for private reflection. Booking and messaging functions can make human support easier to access. For institutions, controlled roles and availability records can improve workflow visibility.

#### 2.2.3 Drawbacks

Conversational systems can encourage over-reliance, misunderstand urgency, generate inappropriate text, or create a false impression of empathy. Information may be sensitive, and poor authentication or authorization can expose records. A system may also exclude users with limited connectivity, low digital literacy, or language needs not represented in the interface. These drawbacks justify Harmony's scope boundary, safety notice, server-side checks, and recommendation for human review.

### 2.3 Existing System

Before Harmony, a student may seek assistance through informal support, the HTU Guidance and Counselling Centre, telephone contact, an appointment, or generic internet information. These channels are valuable but may involve delay, uncertainty, stigma, or no conversational support at the moment a concern occurs.

#### 2.3.1 Component of Existing System

The existing support environment consists of the student, trusted friends/family, counselling staff, telephone/switchboard contact, campus administration, emergency services, and external online resources. It is mainly human-centred and often relies on the student initiating the correct contact.

#### 2.3.2 Process of the System

The typical process is: a student recognises distress; decides whether to disclose it; finds contact information; calls, visits, or requests an appointment; waits for a response; and then receives professional or peer support. In an emergency, the person should contact emergency services or a trusted nearby person immediately.

#### 2.3.3 Problems of the Existing System

The process can be difficult at the disclosure stage. There may be no immediate after-hours channel, no place to write privately before speaking to somebody, no simple overview of counsellor availability, and no seamless progression from first expression to booking. Harmony does not eliminate these problems, but it provides an accessible first interaction and clearer pathways.

# Chapter 3

## Design and Methodology

### 3.1 The Proposed System

Harmony uses iterative prototyping. Requirements were translated into user journeys, components were built in React, and the Node.js API was added for AI, authentication verification, role checks, persistence operations, and safety logic. The design follows a hybrid pattern: deterministic rules control critical selected cases; generative AI handles ordinary supportive dialogue; Firestore supports structured, permission-controlled workflows.

### 3.1 System Specification

#### 3.1.1 Functional Requirements

| ID | Requirement |
|---|---|
| FR1 | A visitor shall be able to start a guest AI conversation. |
| FR2 | The system shall accept a text message and return a supportive response. |
| FR3 | The server shall detect selected urgent phrases before ordinary AI generation. |
| FR4 | The system shall show emergency and campus-support guidance. |
| FR5 | Users shall register, sign in, verify email, reset passwords, and sign out. |
| FR6 | Student accounts shall receive a generated alias. |
| FR7 | Students shall create, open, rename, and delete saved AI conversations. |
| FR8 | Counsellor applicants shall submit details for administrator review. |
| FR9 | Approved counsellors shall publish availability; students shall book open slots. |
| FR10 | Conversation participants shall exchange text and demonstration voice notes. |
| FR11 | Student counsellors shall be able to escalate a conversation. |
| FR12 | Administrators shall approve or reject counsellor applications. |

#### 3.1.2 Non-Functional Requirements

The system should be responsive on desktop and mobile screens; use clear language; show loading and error states; keep API keys out of source code; authenticate protected requests; enforce least-privilege Firestore rules; preserve message order; provide acceptable response feedback; and remain maintainable through separated frontend, API, Firestore helper, and configuration files. Availability depends on third-party services and is therefore a prototype target rather than a service-level guarantee.

### 3.2 Selection of Technologies and Tools

| Technology/tool | Use and reason for selection |
|---|---|
| React 19 | Component-based, state-driven user interface. |
| CSS | Responsive visual layout without a heavy UI framework. |
| Node.js HTTP server | Lightweight API, controlled server-side OpenAI requests, static production serving. |
| OpenAI Node SDK/Responses API | Generates ordinary Harmony replies from instructions and selected conversation context. |
| Firebase Authentication | Email/password accounts, verification, and browser session handling. |
| Google Identity Toolkit | Server-side verification of Firebase ID tokens. |
| Cloud Firestore | Stores profiles, applications, availability, bookings, AI metadata, and conversations. |
| Browser MediaRecorder | Captures demonstration voice notes in the human-support chat. |
| Jest/React Testing Library | Basic component testing. |
| Git/npm/Create React App | Source management, packages, scripts, and build tooling. |

### 3.3 Architecture of The System

```mermaid
flowchart LR
  U[Guest / Student / Counsellor / Admin] --> R[React Frontend]
  R -->|HTTPS JSON + Firebase ID token| A[Node.js API]
  A -->|ordinary support request| O[OpenAI Responses API]
  A -->|verify token| I[Google Identity Toolkit]
  A -->|profiles, bookings, messages| F[Cloud Firestore]
  A -->|prototype fallback / voice-note files| L[Local server storage]
  A --> R
```

The React client handles interface state and sends JSON requests. The Node.js API is the trust boundary: it validates input, verifies tokens, checks roles, calls OpenAI, applies urgent-language handling, and accesses Firestore through helper functions. Firestore rules provide additional data-access controls for browser-based access.

### 3.4 Design of The System

The AI chat keeps up to a limited recent conversation context. A lightweight scope model labels a message as support, casual, or out of scope. Out-of-scope requests receive a fixed redirection reply. The main model is instructed to be warm, concise, non-judgmental, non-diagnostic, and transparent about its limits. A regular expression for selected self-harm/suicide phrases runs first; a match returns a predefined safety message and bypasses ordinary generation.

#### 3.4.1 Flow Chart of the System / Use Case Diagram / Sequence Diagram

**Use-case view**

```mermaid
flowchart TB
  Guest --> G1[Use guest AI chat]
  Student --> S1[Save AI chat with alias]
  Student --> S2[Book counsellor]
  Student --> S3[Message counsellor]
  Counsellor --> C1[Publish availability]
  Counsellor --> C2[Reply / escalate]
  Admin --> A1[Review applications]
  A1 --> A2[Approve or reject]
  G1 --> Safe[Safety and referral guidance]
```

**AI chat sequence**

```mermaid
sequenceDiagram
  participant User
  participant UI as React UI
  participant API as Node API
  participant AI as OpenAI API
  participant DB as Firestore/local fallback
  User->>UI: Enter message
  UI->>API: POST /api/chat
  API->>API: Validate and check urgent pattern
  alt Urgent pattern matches
    API-->>UI: Controlled safety response
  else Ordinary message
    API->>AI: Scope classification and/or reply request
    AI-->>API: Generated text
    API->>DB: Save applicable conversation/message records
    API-->>UI: Reply and conversation id
  end
  UI-->>User: Render message and safety guidance
```

#### 3.4.2 Database Design

| Collection | Key fields | Purpose |
|---|---|---|
| `users` | uid, alias/publicName, role, status | Profile and role record. |
| `publicCounsellors` | publicName, role, status, availabilityStatus | Public directory of approved counsellors. |
| `counsellorApplications` | userId, HTU ID, role requested, status, reviewedAt | Approval workflow. |
| `availability` | counsellorId, start, end, status | Open/booked time slots. |
| `bookings` | studentId, counsellorId, slotId, topic, note | Appointment request/record. |
| `humanConversations` | bookingId, studentId, counsellorId, status | Human-chat ownership. |
| `humanMessages` | conversationId, senderId, type, text/audio metadata, createdAt | Append-only human messages. |
| `aiConversations` | userId, userAlias, title, createdAt, updatedAt | Saved AI conversation metadata. |
| `aiMessages` | conversationId, userId, role, text, urgent, createdAt | Saved AI message records. |

Relationships are primarily one-to-many: one student has many AI conversations/bookings; one counsellor has many slots/bookings/conversations; one conversation has many messages. Firestore rules restrict access to owners, participants, verified counsellors where relevant, and administrators.

# Chapter 4

## System Development and Testing

### 4.1 Implementing of the Design

The frontend is implemented in `src/App.js` and `src/App.css`. It contains welcome, landing, entry, authentication, AI chat, therapist booking, counsellor workspace, human inbox, and admin-review components. The API in `server/server.js` exposes public health/config/counsellor/chat routes and protected profile, booking, conversation, availability, escalation, and admin routes. `server/firestore.js` translates application objects to/from Firestore REST values.

AI messages are sent to `POST /api/chat`. The API validates the JSON body, detects selected urgent text, classifies scope, passes only limited recent context to the main response model, returns the result, and persists signed-in history where configuration permits. If the OpenAI key is absent, the implementation uses a limited demonstration fallback rather than claiming to provide live AI.

#### 4.1.2 Programming /Coding

React hooks manage message state, authentication state, loading state, conversation selection, form fields, and auto-scrolling. The Fetch API sends JSON with Firebase identity tokens. Node.js uses built-in HTTP, filesystem, path, and crypto modules alongside the OpenAI SDK. Environment variables hold secrets and deployment settings; `.env.example` documents names without exposing values.

Important source files are `src/firebase.js`, `src/auth.js`, `src/App.js`, `server/server.js`, `server/firestore.js`, `firestore.rules`, `storage.rules`, and `scripts/dev.js`. `npm start` launches the React development server and local API together; `npm run build` produces an optimised React build.

#### 4.1.3 Main User Interfaces

1. **Welcome/home:** introduces Harmony, explains the two support routes, and presents safety information.
2. **AI chat:** shows a message pane, text composer, typing state, saved chat history for signed-in students, and New/Delete actions.
3. **Authentication:** supports sign-in, registration, verification, and password reset.
4. **Counsellor discovery/booking:** displays approved counsellors and open slots, then creates an anonymous booking.
5. **Counsellor workspace:** publishes availability and manages assigned activity.
6. **Human inbox:** presents student/counsellor threads, text messages, optional demonstration voice notes, and escalation.
7. **Admin review:** approves or rejects pending counsellor applications.

### 4.2 Testing of the New System

Testing included component-level checks, manual functional testing, route/role reasoning, and production compilation. The command `npm run build` completed successfully for the final codebase. The existing React test suite checks that the welcome experience renders key content.

| Test case | Action | Expected result |
|---|---|---|
| Welcome page | Load application | Welcome text and entry action appear. |
| Empty AI message | Submit whitespace | No API request is sent. |
| Support message | Send a stress-related message | Supportive, non-diagnostic response is returned. |
| Out-of-scope message | Ask unrelated trivia | Fixed redirection to support scope is returned. |
| Selected urgent phrase | Send a matching self-harm phrase | Controlled safety response bypasses ordinary AI route. |
| Student registration | Register and verify email | Profile/alias workflow becomes available. |
| Booking | Select open slot and submit | Booking and human conversation are created. |
| Human chat | Send a text message | Participant sees appended message. |
| Access control | Call protected route without valid role | API rejects request. |
| Production build | Run `npm run build` | Optimised compilation succeeds. |

Further testing required before deployment includes API integration tests, Firebase emulator/rule tests, end-to-end browser tests, accessibility assessment, dependency/security audit, load test, clinical-safety review, and usability evaluation with ethical approval.

### 4.3 Documentation

Repository documentation includes `README.md`, `server/README.md`, `CURRENT_SYSTEM_OVERVIEW.md`, `FIREBASE_SETUP.md`, `.env.example`, security-rule files, and this final report. Local setup is: install packages with `npm install`; create `.env` from `.env.example`; configure OpenAI and Firebase values; run `npm start`; then visit `http://localhost:3000`. For a production-like local run, use `npm run build` followed by `npm run serve` and open port 4000.

# Chapter 5

## CONCLUSION AND RECOMMENDATIONS

### 5.1 Conclusion

Harmony demonstrates a practical full-stack approach to a university mental-health support prototype. It brings together supportive AI conversation, deterministic urgent-language handling, identity and role management, privacy-conscious aliases, counsellor verification, availability, booking, human messaging, and administrative review. The architecture deliberately keeps AI within a limited, non-diagnostic role and provides a route to human support.

The project achieves its principal technical objectives as a prototype. Its most important conclusion is not that AI replaces counselling; it is that responsible design must connect digital conversation to human support, clear boundaries, and safety processes. Any move from demonstration to real institutional service requires much stronger operational governance.

### 5.2 Recommendations

1. Obtain formal HTU clinical, legal, privacy, and information-security approval before any real deployment.
2. Co-design safety content with qualified counsellors and Ghana-specific crisis stakeholders.
3. Replace keyword-only urgency detection with clinically reviewed multi-signal triage and clear human escalation protocols.
4. Move voice recordings to approved encrypted storage; define consent, retention, deletion, audit, backup, and breach-response policies.
5. Add notifications, appointment reminders, secure staff alerts, and controlled emergency escalation procedures.
6. Add comprehensive automated API, role, Firestore-rule, accessibility, and end-to-end tests.
7. Conduct usability and accessibility studies with informed consent and distress-response plans.
8. Provide multilingual/local-language content, low-bandwidth support, and inclusive design testing.
9. Add monitoring, rate limiting, abuse protection, secret management, audit logs, and disaster recovery.
10. Evaluate outcomes carefully; do not describe the system as clinically effective without appropriate evidence.

# Bibliography

Firebase. (2026). *Firebase Authentication*. https://firebase.google.com/docs/auth

Firebase. (2026). *Secure data in Cloud Firestore*. https://firebase.google.com/docs/firestore/security/overview

Guntuku, S. C., et al. (2024). An integrative survey on mental health conversational agents to bridge computer science and medical perspectives. *Journal of the American Medical Informatics Association*. https://pmc.ncbi.nlm.nih.gov/articles/PMC11010238/

He, Y., Yang, L., Qian, C., Tong, L., Su, Z., Zhang, Q., & Hou, X. (2023). Conversational agent interventions for mental health problems: Systematic review and meta-analysis of randomized controlled trials. *Journal of Medical Internet Research, 25*, e43862. https://doi.org/10.2196/43862

OpenAI. (2026). *Create a model response: Responses API reference*. https://developers.openai.com/api/reference/cli/resources/responses/methods/create

Weizenbaum, J. (1966). ELIZA—A computer program for the study of natural language communication between man and machine. *Communications of the ACM, 9*(1), 36–45. https://doi.org/10.1145/365153.365168

World Health Organization. (2019). *WHO guideline: Recommendations on digital interventions for health system strengthening*. https://www.who.int/publications/i/item/9789241550505

World Health Organization. (2020). *Guidelines on mental health promotive and preventive interventions for adolescents: Helping adolescents thrive*. https://www.who.int/europe/publications/i/item/9789240011854

# Appendix

## A – Project Plan

| Phase | Activities | Deliverables |
|---|---|---|
| 1. Problem definition | Topic selection, requirements, safety boundary | Proposal and requirements list |
| 2. Research/design | Literature review, wireframes, data model, roles | Design specification and diagrams |
| 3. Frontend | React views, responsive styling, navigation | Usable interface prototype |
| 4. Backend/AI | Node API, OpenAI integration, safety logic | Chat API and controlled responses |
| 5. Cloud workflow | Firebase Auth, Firestore, rules, roles | Accounts and protected data model |
| 6. Human support | Applications, availability, booking, inbox | Counsellor workflow |
| 7. Test/document | Build test, manual checks, report | Final code and documentation |

## B – User Interfaces

The project contains the following interfaces for screenshot insertion in the printed report: welcome page; home page; guest AI chat; signed-in AI history; sign-in/register screen; counsellor discovery; booking form; counsellor availability workspace; human inbox; and administrator review dashboard. Capture screenshots without exposing real email addresses, API keys, voice recordings, or sensitive conversation content.

## C – User Documentation (Guide)

### Student/guest guide

1. Open Harmony and read the safety notice.
2. Choose **Harmony chat** for an AI support conversation or **Find a counsellor** for human support.
3. Type a message and select Send. Use Shift+Enter for a new line where available.
4. If you are in immediate danger or may harm yourself, do not wait for chat: contact Ghana emergency services on **112** and seek a trusted nearby person.
5. Create and verify an account to save AI conversations and book a counsellor. Your counsellor-facing identity is a Harmony alias.
6. Select an approved counsellor and open slot, submit the booking form, then use Messages for the assigned conversation.

### Counsellor guide

1. Register as a counselling applicant and supply the required official information.
2. Wait for administrator approval; do not present the account as verified before approval.
3. Publish realistic future availability slots.
4. Use Messages to respond professionally, maintain boundaries, and follow institutional escalation policy.
5. Escalate cases only according to approved supervisory procedures.

### Administrator guide

1. Sign in with an authorised administrator account.
2. Review pending applications against HTU procedures.
3. Approve only verified applicants with the correct role; reject incomplete or invalid applications.
4. Maintain records and use the system according to institutional privacy/security policy.

