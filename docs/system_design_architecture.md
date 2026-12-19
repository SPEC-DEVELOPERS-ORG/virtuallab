# VIrtualLab — System Design & Architecture

> **Purpose:** This document defines the proposed system architecture and technical design guiding the implementation of **VIrtualLab** (Version 1 MVP). Undecided infrastructure items are marked as **TBD**.

---

## 1. Document Information

| Field | Details |
|---|---|
| Project name | VIrtualLab |
| Document owner | Elias Merga (Technical Lead / Backend Dev 1) |
| Contributors | Elias Merga, Tekleyesus Getachew, Bekam Tilahun, Bontu Ayele, Yishilgeta Shanbel, Tamirat Megersa |
| Version | 1.1 |
| Status | Draft (For Team Review) |
| Last updated | 2026-12-17 |

### 1.1 Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0 | 2026-12-01 | Elias Merga | Initial V1 MVP System Design & Architecture |
| 1.1 | 2026-12-17 | Elias Merga | Added Bontu Ayele as Frontend Dev 4 and separated Teacher Reports UI ownership from Bekam Tilahun. |

---

## 2. System Overview

### 2.1 Purpose

**VIrtualLab** is a web-based virtual Physics laboratory tailored for Ethiopian high school students who lack access to physical science laboratories. It provides an interactive, step-by-step guided 2D lab environment where students construct circuits, measure pendulum oscillations, and test Hooke's law springs while receiving instant validation, safety warnings, and conceptual feedback.

### 2.2 Goals

- **Pedagogical Effectiveness:** Enforce active learning through a **Guided Interactive Model** where each lab step requires a verified user action before unlocking the next step.
- **Accessibility on Constrained Networks:** Deliver smooth 2D interactions on mid-range smartphones/PCs and low-bandwidth mobile data connections without heavy 3D WebGL assets.
- **Measurable Learning Outcomes:** Track student completion, time on task, mistakes made, hints used, and quiz performance so teachers can monitor class progress.

### 2.3 Scope

**In scope (V1 MVP)**
- JWT-based authentication and Role-Based Access Control (`student`, `teacher`).
- Three interactive 2D Physics experiments: **Ohm's Law Circuit Builder**, **Simple Pendulum**, and **Hooke's Law**.
- Guided step-tracker state machine with rule validation, fallback **Demo/Hint** cues, and safe mistake warnings (e.g., short-circuit detection).
- Progress persistence (save/resume), post-lab conceptual quiz, and Teacher Progress/Reports dashboard.

**Out of scope (V1 MVP)**
- 3D WebGL rendering, Chemistry/Biology experiments, real-time WebSocket multiplayer, and custom teacher lab authoring UI.

### 2.4 Users and External Actors

| Actor | Description | Main interactions |
|---|---|---|
| Student | Ethiopian high school student (Grades 9–12) | Registers/logs in, browses experiment catalog, performs guided 2D physics labs, uses hints when stuck, completes post-lab quiz, reviews personal scores. |
| Teacher | High school Physics instructor | Registers/logs in, views student lab progress, completion rates, time spent, mistakes made, and quiz/lab scores across students. |

---

## 3. Requirements

### 3.1 Functional Requirements

| ID | Requirement | Priority | Related feature |
|---|---|---|---|
| FR-01 | Users shall register and authenticate as either a `student` or `teacher` using email and password. | High | Auth & RBAC |
| FR-02 | Students shall browse and launch 3 Physics experiments: Ohm's Law, Simple Pendulum, and Hooke's Law. | High | Experiment Catalog |
| FR-03 | The lab workspace shall display a step-by-step goal sidebar and lock future steps until the current step is validated. | High | Guided State Machine |
| FR-04 | Students shall interact with 2D physics apparatus (drag/drop components, connect wires, adjust sliders, use virtual ruler/stopwatch/multimeter) on a `React-Konva` canvas. | High | 2D Lab Canvas |
| FR-05 | The system shall detect unsafe/invalid setups (e.g., short circuit in Ohm's Law, excessive mass in Hooke's Law), display a safe visual warning, and record the mistake. | High | Error Feedback & Safety |
| FR-06 | Students shall trigger a fallback "Demo/Hint" mode if stuck on a step, highlighting the target action without auto-completing the entire lab. | Medium | Hint/Demo Mode |
| FR-07 | Student progress (current step, completed steps, mistakes, hints used, elapsed time) shall persist to MongoDB Atlas so labs can be resumed. | High | Progress Tracking |
| FR-08 | Upon completing all steps, students shall take a post-lab conceptual quiz and receive a combined lab & quiz summary. | High | Post-Lab Summary |
| FR-09 | Teachers shall access a Reports dashboard displaying student progress, lab scores, time spent, and mistakes per experiment. | High | Teacher Reports |

### 3.2 Non-Functional Requirements

| Category | Requirement / target | How it will be evaluated |
|---|---|---|
| Performance | Initial JS/CSS payload < 500 KB gzipped; 2D canvas renders at $\ge 30$ FPS on mid-range mobile devices; REST API p95 latency < 300 ms. | Lighthouse audit, Chrome DevTools Slow 3G & CPU throttling tests. |
| Availability | 99% uptime during school hours; graceful offline/retry banner if mobile data drops mid-lab. | Health check monitoring and simulated network disconnect testing. |
| Scalability | Support up to 200 concurrent students per school cohort on MongoDB Atlas M0/M2 tier. | Connection pooling and indexed queries verified via load test. |
| Security | Passwords hashed with `bcrypt` ($\ge 10$ rounds); stateless JWT with expiry; strict server-side RBAC on teacher endpoints. | API security review and unauthorized access test cases. |
| Compatibility | Responsive layout from `360px` mobile width to `1440px` desktop; supports touch (`onTouchStart`/`onTouchMove`) and mouse events in `React-Konva`. | Cross-device viewport and touch simulation testing. |

---

## 4. Architecture Overview

### 4.1 Architecture Style

**Selected style:** Client-Server Modular Monolith (React SPA + Node/Express REST API + MongoDB Atlas).

**Reason for selection:**
- Keeps deployment simple and cost-effective for a 6-developer team over a 3-week MVP timeline.
- Executes real-time 2D physics math and canvas rendering locally on the client (`React-Konva`), eliminating network latency during drag-and-drop interactions—critical for low-bandwidth Ethiopian mobile networks.
- Uses lightweight JSON REST calls only at state transitions (step completion, mistake event, save/resume, quiz submission).

**Alternatives considered:**

| Option | Advantages | Disadvantages | Decision |
|---|---|---|---|
| Client-side physics (`React-Konva`) + REST step sync | Zero lag during drag/oscillation; minimal mobile data usage; simple backend. | Requires client-side rule validation backed by server schema verification. | **Selected** |
| Server-authoritative WebSocket simulation | Centralized simulation state. | High bandwidth/latency overhead; unusable on unstable 3G connections. | Rejected |
| 3D WebGL (`Three.js`) | Realistic 3D visuals. | Heavy asset downloads (5–20 MB) and poor performance on budget smartphones. | Rejected |

### 4.2 High-Level Architecture Diagram

```mermaid
flowchart TD
    Student[Student Browser / Mobile] --> ReactApp[React SPA + Tailwind + React-Konva]
    Teacher[Teacher Browser] --> ReactApp

    subgraph Client["Frontend Client (Browser)"]
        ReactApp --> Canvas[2D Physics & React-Konva Engine]
        ReactApp --> StateMachine[Step-by-Step Guided State Machine]
        Canvas <--> StateMachine
    end

    StateMachine -->|REST JSON + JWT| API[Express.js REST API Server]

    subgraph Server["Backend Server (Node.js / Express)"]
        API --> AuthMW[JWT Auth & RBAC Middleware]
        AuthMW --> AuthCtrl[Auth & User Controller]
        AuthMW --> ExpCtrl[Experiment Engine Controller]
        AuthMW --> ProgCtrl[Progress & Teacher Reports Controller]
    end

    AuthCtrl --> DB[(MongoDB Atlas)]
    ExpCtrl --> DB
    ProgCtrl --> DB
```

### 4.3 Architecture Description

1. **Client Layer (`React` + `React-Konva`):** Renders the UI, executes deterministic physics equations ($V=IR$, $T=2\pi\sqrt{L/g}$, $F=-kx$) at 60Hz locally, and evaluates canvas state against the experiment's step rules.
2. **API & Security Layer (`Express.js`):** Exposes versioned `/api/v1` JSON endpoints with `gzip` compression, input validation, and JWT authentication.
3. **Persistence Layer (`MongoDB Atlas`):** Stores user accounts, seeded experiment rule definitions, and granular student progress records.

---

## 5. Technology Stack

| Layer / Concern | Selected technology | Purpose | Status |
|---|---|---|---|
| Client / Frontend | React 18 (Vite) + Tailwind CSS | Lightweight mobile-first SPA and responsive styling | Approved |
| 2D Interactive Canvas | `React-Konva` (`konva`) | Hardware-accelerated 2D HTML5 Canvas scene graph with mouse & touch support | Approved |
| Client State | React Context + `useReducer` | Manages Auth session, active experiment, and Guided State Machine transitions | Approved |
| Backend | Node.js + Express.js | REST API server, business rules, and compression middleware | Approved |
| Database | MongoDB Atlas + Mongoose ODM | Cloud document database for users, JSON experiment rules, and progress | Approved |
| Authentication | JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` | Stateless authentication and password hashing | Approved |
| Hosting / Infrastructure | Frontend: `[TBD — e.g., Vercel/Netlify]`, Backend: `[TBD — e.g., Render/Railway]` | Cloud deployment for client and API | TBD |

---

## 6. Component Design

### 6.1 Component Inventory

| Component | Responsibility | Inputs | Outputs | Owner |
|---|---|---|---|---|
| Auth & User Service (BE) | Registration, login, JWT issuance, RBAC enforcement | Credentials, JWT header | Signed JWT, User profile | Elias Merga |
| Experiment & Progress Service (BE) | Serves experiment rules, saves/resumes step progress, aggregates teacher reports | `experimentId`, step payload, quiz answers | Experiment JSON, `StudentProgress`, Teacher report list | Tekleyesus Getachew |
| App Shell, Student Catalog & Quiz UI (FE) | Routing, Auth views, Student Catalog, Post-Lab Summary and Conceptual Quiz | User interactions, REST JSON | Rendered student pages, quiz submissions | Bekam Tilahun |
| Teacher Dashboard & Reports UI (FE) | Teacher-only dashboard, student progress summaries, experiment completion, scores, time/mistake reporting, filtering and sorting | Teacher interactions, Teacher Reports API JSON | Rendered reports, filters and summaries | Bontu Ayele |
| 2D Lab Canvas & Physics Engine (FE) | Renders 2D apparatus in `React-Konva`, handles drag/drop, computes physics values | Apparatus config, pointer/touch events | Live physics telemetry & workspace state snapshot | Yishilgeta Shanbel |
| Guided State Machine (FE) | Compares canvas state snapshot against step rules, unlocks steps, triggers hints & warnings | Canvas snapshot, `Experiment.steps[]` | Step pass/fail, warning alerts, hint overlays, progress sync triggers | Tamirat Megersa |

### 6.2 Component Interaction (Step Validation & Progress Sync Workflow)

```mermaid
sequenceDiagram
    actor Student
    participant Canvas as React-Konva Canvas
    participant SM as Guided State Machine
    participant API as Express API
    participant DB as MongoDB Atlas

    Student->>Canvas: Connects 9V battery to 10Ω resistor
    Canvas->>Canvas: Computes I = 0.9A (No short circuit)
    Canvas->>SM: Emits workspaceState snapshot
    SM->>SM: Validates snapshot against Step 1 rule
    alt Invalid / Short Circuit Detected
        SM-->>Student: Triggers Safe Visual Warning Modal
        SM->>API: POST /api/v1/progress/:expId/mistake
        API->>DB: Appends mistake record
    else Step Goal Met
        SM-->>Student: Unlocks Step 2 in Sidebar
        SM->>API: POST /api/v1/progress/:expId/step
        API->>DB: Updates completedSteps & currentStep
        DB-->>API: Returns updated StudentProgress
        API-->>SM: 200 OK (Synced)
    end
```

---

## 7. Data Architecture

### 7.1 Data Storage Strategy

| Data category | Storage location | Reason | Sensitivity |
|---|---|---|---|
| User credentials & profiles | MongoDB Atlas (`users` collection) | Structured user lookup with unique email index | Restricted (hashed passwords) |
| Experiment definitions & step rules | MongoDB Atlas (`experiments` collection) | Flexible nested JSON for heterogeneous physics step rules | Public / Internal |
| Student lab progress & scores | MongoDB Atlas (`studentprogresses` collection) | Fast per-student and per-cohort teacher reporting queries | Confidential |

### 7.2 Data Model (Mongoose Schemas)

```mermaid
erDiagram
    USERS ||--o{ STUDENT_PROGRESS : tracks
    EXPERIMENTS ||--o{ STUDENT_PROGRESS : evaluated_in

    USERS {
        ObjectId _id
        string fullName
        string email
        string passwordHash
        string role "student | teacher"
        string gradeLevel
        datetime createdAt
    }

    EXPERIMENTS {
        ObjectId _id
        string slug "ohms-law | simple-pendulum | hookes-law"
        string title
        string description
        object canvasConfig
        array steps "stepNumber, goal, hint, validationRule, targetValues"
        array quizQuestions "question, options, correctIndex"
    }

    STUDENT_PROGRESS {
        ObjectId _id
        ObjectId studentId
        ObjectId experimentId
        string status "not_started | in_progress | completed"
        number currentStep
        array completedSteps
        array mistakes "stepNumber, code, message, timestamp"
        number hintsUsed
        number timeSpentSeconds
        number quizScore
        number totalScore
        datetime updatedAt
    }
```

#### Step Validation JSON Contract (`Experiment.steps[]`)

```json
{
  "stepNumber": 1,
  "title": "Connect Power Source & Resistor",
  "instruction": "Drag the 9V battery and 10Ω resistor onto the board and connect them in series.",
  "hint": "Drag the red terminal of the 9V battery to the left terminal of the 10Ω resistor.",
  "validationRule": {
    "type": "CIRCUIT_MATCH",
    "requiredComponents": ["battery_9v", "resistor_10"],
    "expectedTopology": "SERIES_CLOSED",
    "targetMetrics": {
      "voltage": { "value": 9, "tolerance": 0.1 },
      "current": { "value": 0.9, "tolerance": 0.05 }
    },
    "forbiddenStates": ["SHORT_CIRCUIT"]
  }
}
```

### 7.3 Data Integrity

- **Uniqueness:** `User.email` and `Experiment.slug` have unique indexes. `StudentProgress` enforces a compound unique index on `{ studentId: 1, experimentId: 1 }`.
- **Validation:** Mongoose schema validators and Express request validation enforce valid ranges on quiz scores (`0–100`) and non-negative `timeSpentSeconds`.

---

## 8. API and Integration Design

### 8.1 API Conventions

| Concern | Convention |
|---|---|
| API style | RESTful JSON |
| Base path / versioning | `/api/v1` |
| Authentication | `Authorization: Bearer <JWT>` |
| Authorization | Role-based middleware (`student`, `teacher`) |
| Response format | `{ "success": true, "data": ... }` |
| Error format | `{ "success": false, "error": { "code": "ERROR_CODE", "message": "..." } }` |

### 8.2 Endpoint Inventory

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Register a new student or teacher account | Public |
| `POST` | `/api/v1/auth/login` | Authenticate user and return JWT | Public |
| `GET` | `/api/v1/auth/me` | Retrieve authenticated user profile | Student, Teacher |
| `GET` | `/api/v1/experiments` | List all 3 MVP physics experiments (summary metadata) | Student, Teacher |
| `GET` | `/api/v1/experiments/:slug` | Fetch full experiment instructions, canvas config, step rules, and quiz | Student, Teacher |
| `GET` | `/api/v1/progress/me` | Get progress summary for all experiments for logged-in student | Student |
| `GET` | `/api/v1/progress/:experimentId` | Resume saved state for a specific experiment | Student |
| `POST` | `/api/v1/progress/:experimentId/step` | Record completed step, time delta, and hints used | Student |
| `POST` | `/api/v1/progress/:experimentId/mistake` | Log an unsafe/invalid attempt (e.g., short circuit) | Student |
| `POST` | `/api/v1/progress/:experimentId/complete` | Submit post-lab quiz answers and finalize lab score | Student |
| `GET` | `/api/v1/reports/students` | View aggregated progress, scores, time spent, and mistakes across students | Teacher |

---

## 9. Security Architecture

### 9.1 Identity and Access

- **Authentication:** JWT signed with `JWT_SECRET` (24-hour expiration for V1).
- **Authorization:** `requireAuth` verifies JWT signature; `requireRole('teacher')` restricts `/api/v1/reports/students` exclusively to teachers.
- **Password Storage:** Hashed via `bcryptjs` (salt rounds = 10); `passwordHash` is excluded (`select: false`) from all user query responses.

### 9.2 Application Security

- `helmet` HTTP security headers enabled.
- CORS restricted to `CLIENT_URL` environment variable.
- Server-side scoring calculation on `POST /api/v1/progress/:experimentId/complete` so clients cannot spoof final quiz grades.

---

## 10. Error Handling and Reliability

| Failure scenario | Expected system behavior | Recovery / alert |
|---|---|---|
| Mobile network drops mid-lab | Client continues running 2D physics locally, queues the step-sync payload in `localStorage`, and displays a non-blocking "Offline — retrying sync" badge. | Auto-retries `POST /progress/:experimentId/step` when connectivity returns. |
| Short circuit or spring overload on canvas | Physics engine halts destructive current/extension, displays safe visual warning modal, and logs mistake. | Student resets/adjusts component and continues step. |
| MongoDB Atlas connection interruption | Express returns `503 SERVICE_UNAVAILABLE` with standardized JSON error; Mongoose auto-reconnects. | Health check endpoint `/api/v1/health` flags degraded DB status. |

---

## 11. Deployment and Infrastructure

### 11.1 Environments

| Environment | Purpose | Data | Access |
|---|---|---|---|
| Local | Individual feature development | Local MongoDB or personal Atlas dev DB | All 6 developers |
| Staging / Preview | PR integration and end-to-end testing | Shared MongoDB Atlas Staging cluster | All 6 developers |
| Production | Live V1 MVP release | MongoDB Atlas Production cluster | Technical Lead (Elias Merga) |

### 11.2 Configuration and Secrets

Secrets are managed via `.env` locally and hosting provider secret dashboards in Staging/Production:
- `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL` (Server)
- `VITE_API_BASE_URL` (Client)

---

## 12. Testing Strategy

| Test level | What is tested | Owner / responsibility |
|---|---|---|
| Unit tests | Physics math utilities ($V=IR$, pendulum period, Hooke's law) and step rule evaluators | Yishilgeta Shanbel, Tamirat Megersa |
| API & Integration tests | Auth flow, RBAC restrictions, progress persistence, teacher report aggregation | Elias Merga, Tekleyesus Getachew |
| UI & Low-Bandwidth E2E tests | Mobile responsiveness (`360px`), Slow 3G load speed, full student lab completion & teacher report view | Bekam Tilahun, Bontu Ayele, Tamirat Megersa, All |

---

## 13. Risks, Assumptions, and Open Questions

### 13.1 Risks

| Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|
| Canvas physics state and Step State Machine desynchronize | Medium | High | Define a strict immutable `WorkspaceState` interface in Week 1 before parallel coding begins. | Yishilgeta Shanbel & Tamirat Megersa |
| Slow initial load on Ethiopian 3G mobile data | Medium | High | Enable Express `gzip` compression, lazy-load each experiment canvas with `React.lazy`, and avoid heavy images/fonts. | Bekam Tilahun, Bontu Ayele & Elias Merga |
| Touch drag-and-drop precision issues on small smartphone screens | Medium | Medium | Implement generous magnetic snap radii on `React-Konva` terminals/hooks and zoom/pan controls. | Yishilgeta Shanbel |

### 13.2 Open Questions

| Question | Why it matters | Owner | Due date | Status |
|---|---|---|---|---|
| Which hosting providers will host the React frontend and Express backend? | Needed to configure CORS and CI/CD deployment in Week 3. | Elias Merga | End of Week 2 | Open (TBD) |
| What is the exact GitHub repository URL? | Needed for initial clone and branch setup. | Elias Merga | Day 1 | Open (TBD) |

---

## 14. Repository & Delivery Standards

- **Official repository:** https://github.com/SPEC-DEVELOPERS-ORG/virtuallab
- The four project documents are maintained in the repository's `docs/` directory.
- Repository layout uses `backend/`, `dashboard/`, `frontend/`, and `docs/` as top-level application/documentation folders.
- Feature branches are created from `staging`; Pull Requests target `staging`.
- **Mentor approval:** **@DevNaolAyana** approval is required before merging into `staging` or `main`.
- The MVP delivery window is **3 weeks**, with integration, low-bandwidth/mobile QA, deployment verification, and documentation sign-off completed in Week 3.
