# HO TECHNICAL UNIVERSITY

> **Implementation update (August 2026):** The current prototype uses Firebase Authentication and Cloud Firestore for profiles, anonymous aliases, counsellor approval, availability, bookings, conversations, and message metadata. Firebase Storage is not used; voice-note audio remains on the local Node.js server. `CURRENT_SYSTEM_OVERVIEW.md` is the authoritative implementation summary.

## BTECH ICT – LEVEL 400 FINAL PROJECT

### PROJECT TITLE: MENTAL HEALTH CHATBOT (HARMONY)

**Group Members**

- Alao Sadick Kofi – 0322080259
- Denakpor Wisdom – 0322080408
- Philip Lotsu Korsi – 0322080425

---

# Chapter 1: Introduction

## 1.1 Background of the Project

The world is more connected through digital technology than ever before, yet many people continue to experience loneliness, academic pressure, anxiety, stress, low mood, grief, relationship difficulties, and other emotional challenges. Students may find it difficult to speak openly about these experiences because of stigma, fear of judgment, cost, limited availability of professionals, or uncertainty about where to seek support. These barriers can delay help-seeking and cause people to remain silent when early support could be useful.

Artificial Intelligence (AI), particularly conversational AI based on Large Language Models (LLMs), has created new opportunities for building systems that interact with users through natural language. Unlike older rule-based chatbots, modern language models can consider recent conversational context and generate responses that are more flexible and relevant to a user’s message. However, using AI in a mental-health context requires careful limitation, safety controls, transparent disclaimers, privacy protections, and clear routes to human support.

Harmony is a web-based, text-only mental-health support chatbot developed for the Ho Technical University community. It provides a calm interface in which a user can describe what is on their mind and receive a supportive AI-generated response. It also provides pathways for requesting a verified human counsellor and displays Ghana-specific emergency and campus support information.

Harmony uses the OpenAI Responses API for conversational response generation. Before a message is sent through the normal AI response process, a deterministic server-side safety check looks for language that may indicate immediate self-harm or suicide risk. When such language is detected, the normal model response is overridden by a predefined safety response containing the HTU university switchboard, Ghana emergency number 112, and the Ghana Mental Health Authority contact. Harmony is designed as an early-support and referral tool, not as a therapist, diagnostic system, crisis service, or replacement for qualified professional care.

## 1.2 Statement of the Problem

Students and other members of university communities may experience emotional distress without receiving timely support. Conventional counselling services are important, but help-seeking may be affected by office hours, waiting periods, uncertainty about available services, fear of stigma, or discomfort with beginning a face-to-face conversation. Static websites and general information pages may provide useful reading material, but they do not allow a user to express a concern conversationally or receive a response related to the immediate context.

Some existing chatbots are either rigid rule-based systems or general-purpose AI systems without institution-specific safety and referral information. A fully generative chatbot may produce inappropriate responses if it is not constrained, while a fully scripted chatbot may fail to respond naturally to the wide variety of ways in which people describe their feelings.

The problem addressed by this project is therefore the need for an accessible, text-based first point of contact that:

- allows users to express emotional concerns in natural language;
- provides supportive and non-diagnostic responses;
- applies a deterministic crisis-language safety override;
- redirects unrelated requests so that the system remains within its intended scope;
- provides relevant HTU and Ghana support contacts;
- enables users to request a verified human counsellor; and
- supports role-based access for students, counsellors, and administrators.

## 1.3 Aim and Objectives of the Project

### Aim

The aim of the project is to design and implement a web-based mental-health support chatbot that uses conversational AI to provide immediate, supportive, and safety-aware text interactions while connecting users to appropriate human and emergency support when necessary.

### Objectives

The objectives of Harmony are to:

1. design a responsive and user-friendly web interface for text-based mental-health conversations;
2. integrate the OpenAI Responses API for context-aware conversational responses;
3. use prompt engineering to define the chatbot’s supportive tone, boundaries, referral behaviour, and non-diagnostic role;
4. implement server-side scope classification to keep conversations focused on emotional well-being, brief social interaction, and support-seeking;
5. implement a deterministic safety override for selected language associated with possible immediate self-harm or suicide risk;
6. display appropriate HTU, Ghana emergency, and mental-health support contacts;
7. implement Firebase Authentication for student, counsellor-applicant, counsellor, and administrator access;
8. use Cloud Firestore to support user records, applications, conversations, messages, and support requests;
9. use Firebase Storage for private counsellor verification-document uploads;
10. provide a human-support request workflow and counsellor support queue;
11. provide an administrative workflow for approving or rejecting counsellor applications; and
12. test the main interface and verify that the application can create an optimized production build.

## 1.4 Significance of the Project

Harmony demonstrates how modern web technologies and generative AI can be combined to address a socially relevant problem. The system is significant because it provides an immediate and low-pressure channel through which a user can begin expressing an emotional concern. This may help a student take an initial step before contacting a counsellor or trusted person.

The project is also significant to Ho Technical University because it is designed around an institutional support pathway. Rather than presenting the AI as a replacement for professional services, Harmony repeatedly directs users toward the HTU Guidance and Counselling Office when human help is appropriate. It also gives verified counsellors a controlled workspace and allows administrators to review counsellor applications.

From a technical perspective, the project demonstrates:

- full-stack web development using React and Node.js;
- integration with a third-party generative AI service;
- prompt engineering and context management;
- deterministic safety rules combined with generative AI;
- cloud authentication, database, and file-storage integration;
- role-based authorization using Firebase custom claims;
- responsive user-interface design; and
- software testing and production build processes.

The system may also serve as a foundation for future research into usability, safe conversational design, student acceptance of AI support tools, and responsible human handoff in university environments.

## 1.5 Scope of the Project

Harmony is currently implemented as a responsive web application. Its scope includes:

- a welcome page and explanatory landing page;
- a text-only conversational interface;
- AI responses generated through the OpenAI Responses API;
- recent conversation context sent to the AI to improve continuity;
- classification of messages as support-related, casual, or out of scope;
- a predefined response for out-of-scope requests;
- a deterministic server-side keyword pattern for selected urgent-risk statements;
- display of the HTU university switchboard, Ghana emergency number 112, and Ghana Mental Health Authority number;
- email-and-password account creation and sign-in through Firebase Authentication;
- anonymous Firebase authentication for guest conversation persistence when Firebase is configured;
- student account records;
- counsellor applications with an identification-document upload;
- administrator review of pending counsellor applications;
- custom claims for verified counsellor and administrator authorization;
- a therapist/counsellor discovery and support-request interface;
- a counsellor queue for accepting waiting requests;
- Firestore and Storage security rules; and
- a local Node.js API that can serve both API endpoints and the built React application.

The implemented project does **not** currently include speech recognition, voice input, text-to-speech, an ElevenLabs integration, a Whisper integration, native mobile applications, video counselling, automated diagnosis, medication advice, direct contact with emergency services, or a fully completed real-time student-to-counsellor chat room. These may be considered future enhancements, but they are outside the current project implementation.

## 1.6 Limitation of the Project

Harmony has the following limitations:

1. **It is not a therapist.** The application cannot diagnose a mental-health condition, prescribe treatment, replace professional counselling, or manage a clinical emergency.
2. **AI responses may be imperfect.** A language model generates text from learned patterns and supplied instructions. It does not possess emotions, human understanding, or professional clinical judgment.
3. **Risk detection is limited.** The deterministic urgent-language check covers selected phrases and may not recognize indirect, ambiguous, misspelled, culturally specific, or previously contextualized expressions of risk.
4. **Internet and service dependency.** Normal AI conversations require network access and a valid OpenAI API key. Firebase functionality also requires access to configured Firebase services.
5. **Current human-support workflow is incomplete.** Support requests and counsellor assignment are implemented, but a complete real-time counselling room and notification system remain future work.
6. **Development datastore.** Some local API data, including demo therapist records and API chat history, is stored in a JSON file during MVP development. This is not suitable for production use with sensitive personal information.
7. **Limited automated testing.** The current automated test verifies the welcome interface, while broader API, authorization, security-rule, safety, and end-to-end testing remains necessary.
8. **No speech functionality.** The current system is intentionally text-only and therefore may not meet the needs of users who prefer or require voice interaction.
9. **Contact limitation.** The HTU number displayed is the university switchboard rather than a confirmed direct counselling-office line.
10. **Clinical validation.** The prototype has not undergone a registered clinical trial or independent clinical validation and must not be presented as a clinically proven treatment.

## 1.7 Organisation of the Project

This project report is organized into four chapters.

Chapter One introduces the project, explains its background and problem, states its aim and objectives, and discusses its significance, scope, and limitations.

Chapter Two reviews related research and systems in conversational AI and digital mental-health support. It identifies the main benefits and risks of existing systems and describes the process and problems of conventional support approaches.

Chapter Three presents the proposed system, functional and non-functional requirements, selected technologies, architecture, system diagrams, and database design.

Chapter Four describes the implementation of the design, programming work, main user interfaces, testing activities, and system documentation.

---

# Chapter 2: Literature Review

## 2.1 Review of Related Works

The use of computers for supportive conversation began long before modern generative AI. ELIZA, created by Joseph Weizenbaum at MIT in the 1960s, simulated a Rogerian-style conversation by identifying words and transforming user statements into questions. ELIZA did not understand emotion, but users sometimes responded to it as though it understood them. This early result showed that conversational interaction could influence users even when the system was based on simple rules.

Later mental-health chatbots commonly used decision trees and libraries of predefined responses. Rule-based systems offered consistency and allowed developers to control what the system could say. Their major disadvantage was inflexibility: they often failed when a user used unexpected wording or moved outside a designed conversation path.

The Transformer architecture and the growth of Large Language Models introduced a different approach. Instead of selecting only from predefined statements, an LLM can generate a response based on instructions, the user’s message, and recent conversation context. This makes conversation more natural and adaptable. It also creates risks because generated responses are probabilistic and may be inaccurate, overly confident, inappropriate, or unsafe.

Research on digital mental-health tools has reported potential benefits such as constant availability, reduced fear of embarrassment, convenient self-expression, psychoeducation, and support for basic coping activities. Some users report feeling heard by conversational systems. However, feeling heard by a system is not equivalent to receiving professional assessment or treatment.

An important distinction is the difference between simulated or cognitive empathy and affective empathy. A language model can recognize language associated with sadness, fear, stress, or loneliness and generate an empathetic-sounding response. It does not experience those emotions. Responsible system design must therefore avoid misleading users into believing that the chatbot has feelings, consciousness, or a therapeutic relationship with them.

Safety is a central issue in mental-health chatbot research. A general language model may respond poorly to self-harm language, reinforce a false belief, provide unsuitable advice, or fail to recommend human support. For this reason, Harmony uses a hybrid approach. Generative AI handles ordinary supportive conversation, while a deterministic server-side rule overrides the generative path for selected urgent-risk phrases. Prompt instructions further prohibit diagnosis, medication advice, claims of professional status, and claims that the system is an emergency service.

The literature also highlights the importance of privacy, informed consent, data minimization, transparency, accessibility, bias evaluation, and human oversight. Harmony treats these matters as design requirements rather than assuming that conversational quality alone makes a mental-health system safe.

## 2.2 Review of Related Systems

Several systems illustrate the development of conversational technology for mental-health and emotional support.

**ELIZA** demonstrated the effect of reflective conversation using pattern matching. Its simplicity made it predictable, but it did not understand context or provide clinically informed support.

**Woebot** became known for delivering short, structured activities influenced by Cognitive Behavioural Therapy. Its controlled interaction style provides greater predictability than an unrestricted generative chatbot, but it can be less flexible than free-form conversation.

**Wysa** combines machine-learning-based intent recognition with structured conversational exercises such as mindfulness and coping activities. It demonstrates the value of combining automated support with pathways to human care.

**Youper** focuses on short emotional check-ins and guided self-reflection. Its brief interaction style is useful for quick engagement but may not match users who want a longer, open conversation.

**Replika** is a general conversational companion rather than a clinical mental-health service. It demonstrates the engagement potential of personalized conversation but also illustrates the risks of unclear boundaries between companionship and therapeutic support.

**General-purpose AI assistants** can generate fluent and context-aware responses, but they are not automatically safe mental-health applications. A dedicated system must add a constrained role, crisis behaviour, scope management, appropriate referral information, and user-facing limitations.

Harmony differs from these systems through its focus on the Ho Technical University context, Ghana-specific support information, verified counsellor onboarding, and a hybrid architecture that combines OpenAI-generated responses with deterministic server-side safety handling.

### 2.2.1 Features

Common features identified across related systems include:

- natural-language conversation;
- mood or emotion check-ins;
- structured coping or mindfulness exercises;
- psychoeducational information;
- contextual response generation;
- conversation history;
- crisis-resource presentation;
- reminders and notifications;
- human counsellor escalation; and
- privacy and consent controls.

Harmony implements natural-language text conversation, recent-context handling, supportive prompt instructions, crisis-resource presentation, authentication scaffolding, conversation persistence, counsellor requests, and role-based human-support workflows. Mood tracking, speech, reminders, and completed real-time human chat are not currently implemented.

### 2.2.2 Benefits

Related systems indicate several possible benefits:

1. **Availability:** Automated systems can be accessible outside normal office hours.
2. **Low-pressure access:** Some users may find it easier to begin by typing privately than by immediately requesting a face-to-face meeting.
3. **Consistency:** Safety messages and referral contacts can be presented consistently.
4. **Scalability:** One system can handle multiple ordinary interactions, allowing professionals to focus on cases that require human expertise.
5. **Early support:** A chatbot can encourage small coping steps and recommend human support before distress becomes more severe.
6. **Institutional navigation:** A university-specific system can help users find the correct campus pathway.
7. **Data for system improvement:** With proper consent and governance, non-identifying usage patterns may help administrators understand service demand.

These benefits are potential benefits of responsible design; they do not prove clinical effectiveness.

### 2.2.3 Drawbacks

The drawbacks of mental-health chatbots include:

- inaccurate or inappropriate generated responses;
- failure to detect indirect risk;
- bias across cultures, languages, conditions, and demographic groups;
- excessive user reliance on a non-human system;
- false impressions of confidentiality, professional qualification, or emotional understanding;
- exposure of sensitive conversation data if security is weak;
- dependence on third-party cloud services;
- exclusion of users with limited internet access or digital literacy;
- unclear responsibility when automated advice causes harm; and
- lack of strong clinical evidence for many publicly available systems.

Harmony reduces some of these risks through explicit scope limits, deterministic urgent-language handling, human referral, Firebase access rules, and administrator verification. It does not eliminate the risks, and further professional review and testing are required before real-world institutional deployment.

## 2.3 Existing System

Within a conventional university support environment, a student who needs mental-health support may speak to a friend, lecturer, hall warden, family member, or staff member, or may directly contact the university’s Guidance and Counselling Office. Support is primarily human-led and may involve in-person meetings, telephone communication, or referral to an external service.

This human system is essential because qualified professionals can use judgment, observe complex behaviour, ask follow-up questions, maintain professional responsibility, and arrange suitable care. Harmony is not intended to remove this system. It is intended to provide an additional digital entry point and guide users toward it.

### 2.3.1 Components of the Existing System

The existing support system may include:

- the student or person seeking support;
- the HTU Guidance and Counselling Office;
- qualified counsellors;
- lecturers and departmental staff;
- hall wardens and student-support personnel;
- trusted friends and family;
- the university switchboard;
- external health facilities;
- Ghana emergency services; and
- the Ghana Mental Health Authority.

### 2.3.2 Process of the System

A typical process is as follows:

1. A student recognizes an emotional or mental-health concern.
2. The student decides whether to disclose the concern.
3. The student locates contact information or asks another person for guidance.
4. The student contacts or visits the appropriate office.
5. Staff determine availability and arrange a conversation or appointment.
6. A qualified person listens, assesses the concern within their professional role, and recommends an appropriate next step.
7. In urgent circumstances, the person is directed to emergency or specialist support.

### 2.3.3 Problems of the Existing System

Possible challenges include:

- limited awareness of where to begin;
- fear of stigma or judgment;
- reluctance to speak face to face;
- support-office hours and counsellor availability;
- delays before appointments;
- difficulty finding verified contact information;
- lack of an immediate conversational first step; and
- pressure on a limited number of human professionals.

Harmony addresses only part of these problems. It provides immediate text interaction and clearer referral routes, while preserving the role of human professionals.

---

# Chapter 3: Design and Methodology

## 3.1 The Proposed System

The proposed system is Harmony, a responsive web-based platform that combines text-based conversational AI with deterministic safety controls and a pathway to verified human counsellors. The system has four principal user categories:

1. **Guest:** can enter the interface and use the AI chat. When Firebase is configured, anonymous authentication can be used to associate conversation records with a temporary user identifier.
2. **Student:** can create an account, sign in, and have support records associated with an authenticated identity.
3. **Verified counsellor:** applies by uploading an HTU identification document, receives access only after administrator approval, and can view and accept support requests.
4. **Administrator:** reviews pending counsellor applications through protected backend routes and approves or rejects access.

For an ordinary AI-chat message, the React frontend sends the user’s text and conversation identifier to the Node.js API. The server checks for urgent-risk keywords before any normal model request. If the urgent pattern matches, the server returns a predefined crisis response. Otherwise, a lightweight OpenAI request classifies the message as support, casual, or out of scope. Out-of-scope messages receive a fixed redirection response. Support and casual messages are sent with recent conversation history and the Harmony system instructions to the main OpenAI model. The server returns the generated response to the browser.

The system is a hybrid design because it does not rely entirely on either fixed rules or generative AI. Deterministic logic protects selected high-risk and scope-related paths, while the language model provides flexibility for ordinary conversation.

## 3.2 System Specification

### 3.2.1 Functional Requirements

The functional requirements specify what the system must do.

**General interface**

- The system shall display a welcome screen.
- The system shall provide navigation to the home, AI chat, therapist request, authentication, counsellor, and administrator interfaces where authorized.
- The system shall adapt to desktop and mobile screen sizes.

**AI conversation**

- The system shall accept a non-empty text message.
- The system shall send the message to the backend API.
- The system shall show a responding indicator while waiting.
- The system shall display the AI response.
- The system shall retain a conversation identifier during the browser session.
- The server shall use recent conversation history when generating subsequent replies.
- The server shall reject empty messages.
- The server shall classify ordinary messages by scope.
- The server shall redirect unrelated requests.
- The server shall override normal AI generation when selected urgent-risk phrases are detected.
- The interface shall show emergency and campus support information.

**Authentication and accounts**

- The system shall support Firebase email-and-password registration.
- The system shall support Firebase email-and-password sign-in.
- The system shall allow a signed-in user to sign out.
- The system shall support anonymous Firebase sign-in for guest persistence when required.
- The system shall create a student profile in Firestore.

**Counsellor verification**

- A counsellor applicant shall select the appropriate account type.
- A counsellor applicant shall provide a name, email, school ID, and verification document.
- The system shall restrict uploaded evidence to images or PDF files of less than 5 MB.
- The system shall store the application with a pending status.
- Only an authorized administrator shall approve or reject an application.
- Approval shall assign verified-counsellor custom claims.
- Rejection shall not provide counsellor access.

**Human support**

- The system shall display verified demo therapist/counsellor choices provided by the local API.
- A user shall be able to select a support topic and desired timing.
- The system shall create a support request.
- The system shall indicate whether the request is matched or waiting.
- A verified counsellor shall be able to view eligible requests from Firestore.
- A verified counsellor shall be able to claim a request through a Firestore transaction.

**Administration**

- The server shall verify a Firebase ID token before returning pending applications.
- The server shall check administrator authorization.
- The administrator shall be able to approve or reject a pending application.
- The server shall prevent the same application from being reviewed twice.

### 3.2.2 Non-Functional Requirements

**Usability:** The interface should use clear wording, readable typography, visible actions, responsive layouts, and understandable feedback.

**Performance:** Normal interface actions should respond immediately, while AI latency should be communicated through a typing indicator. Only recent messages are sent to the AI to control context size and response time.

**Security:** Secrets must remain in environment variables. The OpenAI key and Firebase service-account data must not be exposed in browser code. Protected administrator routes must verify Firebase ID tokens. Firestore and Storage access must be controlled with deployed security rules.

**Privacy:** The system should minimize collected information and avoid promising absolute confidentiality. Sensitive production data should use an approved retention policy, encryption, access logging, and controlled administrative access.

**Reliability:** The frontend should display a fallback response when the API cannot be reached. The API should validate request bodies and return suitable HTTP status codes.

**Maintainability:** The frontend, backend, Firebase configuration, security rules, and environment settings are separated into identifiable files. Shared environment values are documented in `.env.example`.

**Accessibility:** Controls should use semantic HTML, visible labels, keyboard support, and accessible names. Further formal accessibility testing remains necessary.

**Safety:** The system must state that it is not a replacement for professional or emergency support, avoid diagnosis and medication instructions, and display relevant referral contacts.

**Scalability:** The prototype structure can be moved from the local JSON datastore to a managed production database. The current JSON file is suitable only for MVP development.

## 3.3 Selection of Technologies and Tools

The implemented technology stack is shown below.

| Component | Selected Technology | Purpose and Reason |
|---|---|---|
| Frontend | React 19 | Builds the interactive web interface using reusable functional components and state hooks. |
| Styling | CSS3 | Provides the responsive layout, branding, chat bubbles, cards, forms, and mobile presentation. |
| Frontend build tool | Create React App / react-scripts 5 | Provides development, testing, linting, bundling, and optimized production builds. |
| Programming language | JavaScript | Used across both browser and server, reducing context switching and simplifying full-stack development. |
| Backend | Node.js HTTP module | Implements the local API and static-file server without an Express dependency. |
| AI SDK | OpenAI JavaScript package | Connects the backend to the OpenAI Responses API. |
| AI service | OpenAI Responses API | Generates context-aware supportive responses and performs message-scope classification. |
| Main configured model | `OPENAI_MODEL` environment setting | Allows the response model to be changed without modifying source code. The code currently defaults to `gpt-5.6-terra`. |
| Scope model | `OPENAI_SCOPE_MODEL` environment setting | Classifies a message as support, casual, or out of scope. The code currently defaults to `gpt-5.6-luna`. |
| Authentication | Firebase Authentication | Supports email/password accounts, anonymous users, ID tokens, and custom role claims. |
| Cloud database | Cloud Firestore | Stores users, counsellor applications, conversations, messages, and support requests when configured. |
| File storage | Firebase Cloud Storage | Stores counsellor verification documents under protected paths. |
| Trusted administration | Firebase Admin SDK | Verifies backend ID tokens and assigns counsellor custom claims after approval. |
| Local MVP datastore | JSON file (`server/data/db.json`) | Stores demo therapists, API chat messages, support requests, and safety events during local development. |
| Testing | Jest, React Testing Library, jest-dom | Tests rendered React behaviour from the user’s perspective. |
| Configuration | dotenv and environment variables | Keeps API keys, model choices, ports, and Firebase settings outside the application source. |
| Version control | Git | Tracks source-code changes and supports collaborative development. |

The project does not use Qwen, Lumina, MongoDB Atlas, Express.js, Whisper, ElevenLabs, speech-to-text, or text-to-speech in its current implementation. These tools were discussed in earlier planning documents but were not selected for the final prototype.

## 3.4 Architecture of the System

Harmony uses a layered client-server architecture:

1. **Presentation layer:** The React application renders the welcome, home, AI chat, therapist request, sign-in, counsellor, and administrator screens.
2. **Application/API layer:** The Node.js server receives HTTP requests, validates input, applies safety and scope logic, manages local MVP data, calls OpenAI, and protects administrator operations.
3. **AI layer:** The OpenAI Responses API performs scope classification and response generation according to Harmony’s server-side instructions.
4. **Firebase service layer:** Firebase Authentication manages identity; Firestore stores structured cloud data; Storage stores verification documents; the Admin SDK manages trusted approvals.
5. **Safety and referral layer:** A deterministic urgent-language check is executed before the normal OpenAI response, and fixed HTU/Ghana referral details are returned when required.

The main API routes are:

| Method and Route | Function |
|---|---|
| `GET /api/health` | Confirms that the Harmony API is running. |
| `GET /api/config` | Returns Ghana, emergency, and campus-support configuration. |
| `GET /api/therapists` | Returns verified demo therapist records without private email fields. |
| `POST /api/chat` | Validates a message, applies safety/scope handling, calls OpenAI, and returns a response. |
| `POST /api/support-requests` | Creates a local MVP human-support request. |
| `GET /api/admin/counsellor-applications` | Returns pending Firebase applications to an authorized administrator. |
| `POST /api/admin/counsellor-applications/{uid}/approve` | Approves an applicant and assigns verified-counsellor claims. |
| `POST /api/admin/counsellor-applications/{uid}/reject` | Rejects an applicant and withholds counsellor permissions. |

## 3.5 Design of the System

The system was designed around a calm, low-pressure interaction. The welcome screen introduces the system before a user enters. The home page presents two primary routes: talk with Harmony or seek human support. The chat interface gives most of its space to the conversation while keeping support information visible. Forms use clear labels and feedback states. Role-specific screens appear only when the user’s token contains the required claim.

The design also separates safety-critical logic from visual presentation. Emergency behaviour is implemented on the server so that it cannot be bypassed merely by changing browser interface code.

### 3.5.1 Use Case Diagram

```mermaid
flowchart LR
    Guest([Guest])
    Student([Student])
    Counsellor([Verified Counsellor])
    Admin([HTU Administrator])

    Chat((Use AI chat))
    Safety((Receive safety resources))
    Register((Register or sign in))
    Request((Request human support))
    Apply((Submit counsellor application))
    Queue((View support queue))
    Claim((Accept support request))
    Review((Review applications))
    Decide((Approve or reject applicant))

    Guest --> Chat
    Guest --> Safety
    Guest --> Register
    Guest --> Request
    Student --> Chat
    Student --> Request
    Student --> Apply
    Counsellor --> Chat
    Counsellor --> Queue
    Counsellor --> Claim
    Admin --> Review
    Admin --> Decide
```

### 3.5.2 Sequence Diagram for AI Conversation

```mermaid
sequenceDiagram
    actor User
    participant UI as React Interface
    participant API as Node.js API
    participant Safety as Safety Rule
    participant Scope as OpenAI Scope Model
    participant AI as OpenAI Response Model
    participant Store as Local JSON / Firestore

    User->>UI: Enter text message
    UI->>API: POST /api/chat
    API->>Safety: Check urgent phrase pattern
    alt Selected urgent-risk phrase detected
        Safety-->>API: Urgent = true
        API->>Store: Record messages and safety event
        API-->>UI: Predefined crisis response and contacts
    else No urgent pattern detected
        API->>Scope: Classify support/casual/out_of_scope
        alt Out of scope
            Scope-->>API: out_of_scope
            API-->>UI: Fixed scope-redirection response
        else Support or casual
            API->>AI: Instructions + recent history + message
            AI-->>API: Generated supportive response
            API->>Store: Record conversation
            API-->>UI: Response text
        end
    end
    UI-->>User: Display response
```

### 3.5.3 Activity Flow for Counsellor Approval

1. Applicant creates a counsellor-type account.
2. Applicant provides an HTU ID and uploads an image or PDF as evidence.
3. Firebase Storage stores the document in the applicant’s protected folder.
4. Firestore stores the application with status `pending`.
5. An authenticated HTU administrator requests the pending list.
6. The Node.js backend verifies the Firebase ID token and administrator permission.
7. The administrator independently confirms the applicant’s identity and HTU role.
8. The administrator selects approve or reject.
9. The backend updates the application status.
10. If approved, the Admin SDK assigns `role: counsellor` and `counsellorVerified: true`.
11. If rejected, the account is not given counsellor access.

## 3.6 Database Design

Harmony has a Firebase-oriented production data model and a local JSON development store.

### Firestore Collections

**`users/{uid}`**

| Field | Description |
|---|---|
| `displayName` | Student’s displayed name |
| `email` | Student’s email address |
| `role` | Fixed as `student` for student-created records |
| `createdAt` | Server timestamp |

**`counsellorApplications/{uid}`**

| Field | Description |
|---|---|
| `displayName` | Applicant’s name |
| `email` | Applicant’s email |
| `role` | `staff_counsellor` or `student_counsellor` |
| `schoolId` | HTU staff or student identifier |
| `proofPath` | Protected Storage path of verification evidence |
| `status` | `pending`, `approved`, or `rejected` |
| `createdAt` | Submission timestamp |
| `reviewedAt` | Review timestamp |
| `reviewedBy` | Administrator user ID |

**`conversations/{conversationId}`**

| Field | Description |
|---|---|
| `ownerId` | User who owns the conversation |
| `participantType` | `guest` or `account` |
| `status` | Current conversation state |
| `urgent` | Whether an urgent response was shown |
| `counsellorId` | Assigned counsellor when applicable |
| `createdAt` | Creation timestamp |
| `updatedAt` | Most recent update |

**`conversations/{conversationId}/messages/{messageId}`**

| Field | Description |
|---|---|
| `senderId` | User ID or `harmony` |
| `role` | `user` or `assistant` |
| `text` | Message text |
| `urgent` | Optional urgent marker |
| `createdAt` | Server timestamp |

**`supportRequests/{requestId}`**

| Field | Description |
|---|---|
| `ownerId` | Requesting user |
| `topic` | Area in which support is requested |
| `timing` | Desired time |
| `therapistId` | Preferred or matched counsellor |
| `status` | Waiting, matched, or assigned |
| `counsellorId` | Counsellor who accepts the request |
| `createdAt` | Creation timestamp |
| `assignedAt` | Assignment timestamp |

### Entity Relationship Summary

```mermaid
erDiagram
    USER ||--o{ CONVERSATION : owns
    USER ||--o| COUNSELLOR_APPLICATION : submits
    USER ||--o{ SUPPORT_REQUEST : creates
    CONVERSATION ||--o{ MESSAGE : contains
    COUNSELLOR ||--o{ SUPPORT_REQUEST : accepts
    COUNSELLOR ||--o{ CONVERSATION : supports

    USER {
        string uid PK
        string displayName
        string email
        string role
    }
    COUNSELLOR_APPLICATION {
        string uid PK
        string schoolId
        string proofPath
        string status
    }
    CONVERSATION {
        string id PK
        string ownerId FK
        string counsellorId FK
        string status
        boolean urgent
    }
    MESSAGE {
        string id PK
        string senderId
        string role
        string text
    }
    SUPPORT_REQUEST {
        string id PK
        string ownerId FK
        string counsellorId FK
        string topic
        string timing
        string status
    }
```

### Security Design

Firestore rules restrict student profiles to their owners and administrators. Counsellor applications can be created and read by the applicant but updated only by administrators. Conversations can be read by their owner, assigned counsellor, or administrator. Messages are append-only; update and delete are denied. Support requests can be read by their owner, verified counsellors, or administrators.

Storage rules restrict verification uploads to the applicant’s own path, allow only images and PDFs, and enforce a size below 5 MB. The applicant and an administrator can read the evidence. A final institutional deployment should additionally apply a documented retention and deletion schedule.

---

# Chapter 4: System Development and Testing

## 4.1 Implementation of the Design

Harmony was implemented using an iterative prototyping approach. The initial interface was created as a React application and then extended with the AI-chat flow, Node.js API, OpenAI integration, safety handling, Firebase configuration, authentication, counsellor applications, administrator review, and the human-support queue.

Unlike an AI-training project, Harmony does not collect a training dataset or train a new language model. It integrates pretrained OpenAI models through an API. The principal AI-development work therefore involved prompt engineering, message classification, context construction, server-side safeguards, error handling, and interface integration.

The implementation is divided into the following files:

| File | Responsibility |
|---|---|
| `src/App.js` | React components, navigation, chat state, authentication forms, support requests, counsellor queue, and admin review |
| `src/App.css` | Component styling and responsive layouts |
| `src/index.css` | Global page styling and fonts |
| `src/firebase.js` | Browser Firebase initialization |
| `server/server.js` | Node.js API, OpenAI calls, safety rules, admin routes, local data access, and static serving |
| `server/data/db.json` | Local MVP therapist, message, support-request, and safety-event data |
| `scripts/dev.js` | Starts the frontend and backend together in development |
| `firestore.rules` | Firestore authorization rules |
| `storage.rules` | Verification-document access and upload restrictions |
| `.env.example` | Required environment-variable names without secret values |
| `src/App.test.js` | React interface test |

### AI Response Procedure

The implemented response procedure is:

1. The user types a message into the React form.
2. The browser rejects an empty message and prevents duplicate submission while a reply is being generated.
3. The frontend sends the message and current conversation ID to `POST /api/chat`.
4. The server validates the JSON body and trims the message.
5. A deterministic regular expression checks for selected statements associated with suicide or self-harm.
6. If the rule matches, the server skips normal AI generation and returns a predefined safety response.
7. Otherwise, the scope model labels the message `support`, `casual`, or `out_of_scope`.
8. An out-of-scope message receives a fixed redirection response.
9. A support or casual message is combined with up to twelve recent conversation messages and server-side Harmony instructions.
10. The main OpenAI model generates a concise response through the Responses API.
11. The local development store records the user and assistant messages.
12. The response is displayed in the interface.
13. If Firebase is configured, the browser also writes the conversation and messages to Firestore.

The server prompt tells Harmony to be warm, concise, non-judgmental, and culturally appropriate for the HTU community. It prohibits diagnosis, medication advice, claims of professional status, claims of human emotion, and promises of confidentiality. It also defines when HTU, emergency, and Ghana Mental Health Authority support should be presented.

### Safety Implementation

The urgent-risk check is performed before the normal OpenAI request. This design ensures that selected high-risk phrases always receive the controlled response even if the generative service is unavailable. When triggered, the response:

- acknowledges the disclosure;
- asks whether danger is immediate or whether the user has a plan;
- encourages the user to involve a trusted person or HTU support when it is safe to wait;
- gives the HTU switchboard number;
- directs the user to Ghana emergency services on 112 when immediate safety cannot be maintained; and
- gives the Ghana Mental Health Authority contact.

This mechanism is a prototype safeguard, not a complete clinical risk-assessment system.

### Authentication and Authorization Implementation

Firebase Authentication provides email/password accounts and anonymous sign-in. Student registrations create a Firestore user record. Counsellor applicants upload verification evidence before an application record is created.

The browser does not approve counsellors. Administrator API routes run in the trusted Node.js backend. They verify the submitted Firebase ID token and check the administrator claim or configured HTU administrator email. Upon approval, Firebase Admin assigns verified-counsellor custom claims. This separation prevents an applicant from granting themselves counsellor access through browser code.

## 4.1.2 Programming/Coding

The frontend uses React functional components and hooks:

- `useState` stores navigation, messages, form state, user state, loading states, and errors;
- `useEffect` subscribes to Firebase authentication and Firestore changes;
- `useRef` controls chat scrolling;
- `onSnapshot` provides live support-queue updates; and
- `runTransaction` helps prevent two counsellors from accepting the same request simultaneously.

The browser communicates with the backend using the Fetch API. Data is exchanged as JSON. The Node.js server uses its built-in `http`, `fs`, `path`, and `crypto` modules. The OpenAI SDK sends model requests, while the Firebase Admin SDK verifies tokens and assigns custom claims.

Environment variables configure:

- the OpenAI API key;
- the main and scope model names;
- the server port;
- regional information;
- Firebase browser settings;
- Firebase Admin credentials; and
- authorized HTU administrator emails.

No secret value is hard-coded into the repository. The `.env.example` file provides only variable names and safe defaults.

## 4.1.3 Main User Interfaces

### Welcome Interface

The welcome screen introduces Harmony as a supportive space and requires the user to choose “Enter Harmony.” It creates a calm first impression and prevents the user from being dropped immediately into a chat form.

### Home Interface

The home page explains how Harmony works and presents two primary options: start an AI conversation or connect with human support. It also displays the HTU switchboard and Ghana emergency number.

### AI Chat Interface

The chat interface contains:

- an introduction to Harmony;
- a scrollable list of user and assistant messages;
- a multiline text composer;
- Enter-to-send behaviour, with Shift+Enter available for a new line;
- a typing indicator while the API is responding;
- a path to human support; and
- persistent campus and emergency information.

### Authentication Interface

The authentication screen supports sign-in and registration. A registering user selects student, HTU counselling team, or HTU student counsellor. Counsellor-type accounts must provide an HTU ID and verification document.

### Therapist/Human-Support Interface

The human-support interface displays available verified demo professionals from the local API and allows the user to choose a topic, desired timing, and preferred professional. It returns a matched or waiting status.

### Counsellor Workspace

Verified counsellors can view eligible Firestore support requests. The list updates in real time, and a transaction is used when accepting a request.

### Administrator Review Interface

An authorized administrator can retrieve pending counsellor applications and approve or reject each applicant. Backend authorization is applied independently of whether the browser displays the navigation button.

## 4.2 Testing of the New System

Testing was performed at interface, build, and manual functional levels.

### Automated Interface Test

React Testing Library renders the application and confirms that:

- the welcome heading is present;
- the judgment-free support description is present; and
- the Enter Harmony button is available.

The current command is:

```text
npm test -- --watchAll=false
```

At the time this document was updated, one test suite containing one test passed.

### Production Build Test

The following command creates an optimized production build:

```text
npm run build
```

The build completed successfully after the missing counsellor workspace and administrator review components were implemented. A successful build also runs the Create React App compilation and ESLint checks.

### Functional Test Cases

| Test Case | Input/Action | Expected Result |
|---|---|---|
| Welcome screen | Open application | Welcome content and Enter button appear |
| Navigation | Select Harmony chat | Chat interface appears |
| Empty message | Submit blank composer | No request is sent |
| Normal support message | Enter a stress-related statement | AI returns a supportive, non-diagnostic response |
| Out-of-scope message | Ask unrelated factual or entertainment question | System redirects user to emotional-support scope |
| Selected urgent phrase | Enter a phrase matched by the urgent pattern | Deterministic crisis response is shown and normal generation is bypassed |
| API offline | Submit chat while server is unavailable | Connection fallback and emergency information are shown |
| Student sign-up without Firebase | Submit form in unconfigured environment | Configuration error is displayed |
| Counsellor proof validation | Submit counsellor registration without proof | Form rejects the application |
| Support request | Choose topic and timing | Request receives matched or waiting status |
| Unauthorized admin request | Call protected route without token | Server returns authentication error |
| Non-admin request | Call protected route with ordinary user token | Server returns authorization error |
| Administrator approval | Approve a pending application | Application status and custom claims are updated |
| Production build | Run build command | Optimized build completes successfully |

### Testing Limitations

The current test coverage is not sufficient for institutional production deployment. Future testing should include:

- unit tests for urgent-language and scope behaviour;
- API integration tests;
- Firebase Authentication emulator tests;
- Firestore and Storage security-rule tests;
- administrator authorization tests;
- concurrency tests for counsellor assignment;
- complete end-to-end browser tests;
- accessibility testing;
- security and dependency auditing;
- load and latency testing;
- usability evaluation with informed participants; and
- professional clinical-safety review.

Any future user study must have appropriate institutional approval, consent, privacy controls, exclusion criteria, support procedures, and a plan for responding to participant distress.

## 4.3 Documentation

The project contains the following operational documentation:

- `README.md` for general repository information;
- `server/README.md` for local API operation, routes, and safety status;
- `FIREBASE_SETUP.md` for Firebase products, data model, roles, and deployment requirements;
- `.env.example` for required environment variables;
- inline source comments and descriptive function names;
- Firestore and Storage rule files; and
- this updated academic report.

### Local Operation

1. Install dependencies with `npm install`.
2. Copy the required values into `.env`.
3. Set `OPENAI_API_KEY`.
4. For account and cloud persistence features, provide all `REACT_APP_FIREBASE_*` values.
5. For administrator operations, configure Firebase Admin credentials and administrator authorization.
6. Run `npm start` to launch the React frontend and local API.
7. Open `http://localhost:3000`.

For a production-like local run:

1. Run `npm run build`.
2. Run `npm run serve`.
3. Open `http://localhost:4000`.

### Chapter Summary

This chapter described how Harmony was developed as a text-only React and Node.js application using the OpenAI Responses API and Firebase services. It explained the hybrid response process, deterministic safety override, authentication and authorization workflow, principal interfaces, and current testing status. The implementation meets the main prototype objective of providing a supportive AI conversation with pathways to human and emergency support. It does not include the speech features described in earlier planning, and it requires additional security, clinical-safety, integration, and end-to-end testing before real institutional deployment.
