# VIrtualLab — Team Assignments & Delivery Plan

**Project:** VIrtualLab (Version 1 MVP)  
**Version:** 1.1  
**Team size:** 6 Developers  
**Project timeline:** 3-Week MVP Sprint (Start: [TBD] – Target: [TBD])  
**Delivery milestones:** Week 1 Foundation & Contracts → Week 2 Core Engine & Labs → Week 3 Integration, Reports, QA & Release

---

## 1. Purpose

This document distributes the work defined in `task.md` across the 6-person **VIrtualLab** engineering team. It establishes accountable owners, dependencies, and a 3-week sprint schedule.

Companion documents:
- `task.md` — master task checklist and MVP scope.
- `system_design_architecture.md` — technical architecture, Mongoose schemas, and API contracts.
- `git-workflow.md` — branching, commits, pull requests, and code review rules.

---

## 2. Team Members & Responsibilities

| Member | Role | Primary responsibility | Secondary responsibility |
|---|---|---|---|
| **Elias Merga** | Technical Lead / Document Owner & Backend Dev 1 | System architecture, repo setup, Express core server, MongoDB Atlas connection, JWT Auth & RBAC APIs | PR reviews, deployment configuration, API documentation |
| **Tekleyesus Getachew** | Backend Dev 2 | Experiment & StudentProgress Mongoose schemas, step-rule JSON design, seed scripts (3 labs), Progress & Teacher Report APIs | Backend API testing, quiz scoring logic |
| **Bekam Tilahun** | Frontend Dev 1 | React + Vite + Tailwind app shell, routing, Auth UI, Student Dashboard/Catalog, Post-Lab Summary/Quiz UI | Mobile responsiveness & low-bandwidth bundle optimization |
| **Bontu Ayele** | Frontend Dev 4 | Teacher Dashboard & Reports UI, student progress overview, report filtering, scores/time/mistake summaries, and integration with the Teacher Reports API | Teacher-facing UX, report-table responsiveness, and report UI testing |
| **Yishilgeta Shanbel** | Frontend Dev 2 | `React-Konva` 2D interactive canvas, touch/mouse draggables, virtual tools (multimeter, ruler, stopwatch), and real-time physics math for all 3 labs | Canvas performance optimization & physics unit tests |
| **Tamirat Megersa** | Frontend Dev 3 | Step-by-Step Guided State Machine, step-tracker sidebar, rule validation engine, fallback Demo/Hint mode, and safe visual error/warning modals | State machine unit tests & offline progress queue |

---

## 3. 3-Week MVP Sprint Schedule

| Sprint Week | Focus Area | Key Milestones & Exit Criteria |
|---|---|---|
| **Week 1** | Foundation, Architecture & Contracts | Repo initialized; Express + MongoDB Atlas & React + `React-Konva` skeletons running; `User`, `Experiment`, and `StudentProgress` schemas & step-validation JSON contract locked; JWT Auth & App Shell routing complete. |
| **Week 2** | Core Backend APIs, 2D Canvas & State Machine | Experiment CRUD & Progress APIs functional with seeded JSON for **Ohm's Law**, **Simple Pendulum**, and **Hooke's Law**; `React-Konva` interactive apparatus & physics math working; Guided State Machine validating steps locally. |
| **Week 3** | Full-Stack Integration & Teacher Reports | Frontend canvas & state machine connected to backend save/resume progress APIs; Post-lab conceptual quiz & scoring live; Teacher Progress & Reports dashboard displaying student scores, time spent, and mistakes. |
| **Week 4** | Low-Bandwidth QA, Bug Fixes & Deployment | Slow-3G network throttling & mobile viewport (`360px`) testing passed; short-circuit & spring overload safety warnings verified; production deployment live and seeded; documentation finalized. |

---

## 4. Detailed Assignments by Developer

### 4.1 Elias Merga — Technical Lead & Backend Dev 1 (Auth & Core API)

**Primary responsibility:** Repository & architecture leadership, Express server foundation, MongoDB Atlas integration, JWT authentication, and Role-Based Access Control (`student` / `teacher`).

#### Task BE1-1 — Project Foundation & Express Core Setup
- **Priority:** P0 | **Sprint:** Week 1 | **Depends on:** None | **Collaborates with:** All
- **Objective:** Initialize the monorepo/project structure, `.env.example`, `.gitignore`, Express server with `compression`, `helmet`, `cors`, centralized error handling, and MongoDB Atlas connection.
- **Acceptance criteria:**
  - Server boots cleanly and connects to MongoDB Atlas.
  - `GET /api/v1/health` returns `200 OK` with database connection status.
  - All 4 project documents are committed to `/docs`.

#### Task BE1-2 — User Schema, JWT Authentication & RBAC Middleware
- **Priority:** P0 | **Sprint:** Week 1 | **Depends on:** BE1-1 | **Collaborates with:** Tekleyesus Getachew, Bekam Tilahun
- **Objective:** Implement the `User` Mongoose schema (`student` and `teacher` roles), `bcryptjs` password hashing, `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, and `requireAuth` / `requireRole` middleware.
- **Acceptance criteria:**
  - Students and teachers can register and receive a valid signed JWT.
  - Protected routes reject missing/invalid tokens with `401` and unauthorized roles with `403`.

#### Task BE1-3 — Deployment & Release Coordination
- **Priority:** P0 | **Sprint:** Week 3 | **Depends on:** All P0 features | **Collaborates with:** Bekam Tilahun, Tekleyesus Getachew
- **Objective:** Configure production hosting environments, environment secrets, and verify end-to-end production deployment.
- **Acceptance criteria:**
  - Live frontend communicates securely with live backend and MongoDB Atlas production cluster.

---

### 4.2 Tekleyesus Getachew — Backend Dev 2 (Experiment Engine & Progress Tracking)

**Primary responsibility:** Experiment & StudentProgress data modeling, JSON step-validation schemas, database seeding for all 3 physics labs, progress persistence APIs, and Teacher Reports aggregation.

#### Task BE2-1 — Experiment & StudentProgress Schemas + Seed Data
- **Priority:** P0 | **Sprint:** Week 1 | **Depends on:** BE1-1 | **Collaborates with:** Tamirat Megersa, Yishilgeta Shanbel
- **Objective:** Design and implement `Experiment` and `StudentProgress` Mongoose models and author the JSON seed definitions (steps, target values, tolerances, hints, quiz questions) for **Ohm's Law**, **Simple Pendulum**, and **Hooke's Law**.
- **Acceptance criteria:**
  - Running `npm run seed` populates all 3 experiments cleanly in MongoDB Atlas without duplicates.
  - Step validation rule keys match the frontend `WorkspaceState` contract.

#### Task BE2-2 — Experiment & Student Progress Save/Resume APIs
- **Priority:** P0 | **Sprint:** Week 2 | **Depends on:** BE1-2, BE2-1 | **Collaborates with:** Tamirat Megersa, Bekam Tilahun
- **Objective:** Build `GET /api/v1/experiments`, `GET /api/v1/experiments/:slug`, `GET /api/v1/progress/me`, `GET /api/v1/progress/:experimentId`, `POST /api/v1/progress/:experimentId/step`, `POST /api/v1/progress/:experimentId/mistake`, and `POST /api/v1/progress/:experimentId/complete`.
- **Acceptance criteria:**
  - Students can complete steps, log mistakes/hints, refresh the browser, and resume from their exact saved step.
  - Quiz submission calculates `quizScore` and `totalScore` server-side.

#### Task BE2-3 — Teacher Lab Progress & Reports API
- **Priority:** P0 | **Sprint:** Week 3 | **Depends on:** BE2-2 | **Collaborates with:** Bekam Tilahun
- **Objective:** Implement `GET /api/v1/reports/students` (restricted to `teacher` role) returning student names, grade levels, per-experiment completion status, scores, time spent, and mistakes made.
- **Acceptance criteria:**
  - Returns accurate aggregated metrics sorted/filterable by experiment and student.
  - Rejects `student` JWT tokens with `403 Forbidden`.

---

### 4.3 Bekam Tilahun — Frontend Dev 1 (App Shell, Student Dashboard & Quiz UI)

**Primary responsibility:** React app foundation, mobile-first layout, authentication screens, Student Experiment Catalog, and Post-Lab Summary/Conceptual Quiz UI.

#### Task FE1-1 — React App Shell, Routing & Auth UI
- **Priority:** P0 | **Sprint:** Week 1 | **Depends on:** BE1-2 (contract) | **Collaborates with:** Elias Merga
- **Objective:** Set up Vite + React + Tailwind CSS, Axios API client with JWT interceptor, `ProtectedRoute` role guards, Login/Register pages, and mobile-first responsive navigation shell.
- **Acceptance criteria:**
  - Users can register/log in as Student or Teacher and persist session across reloads.
  - Layout renders cleanly on `360px` mobile screens without horizontal overflow.

#### Task FE1-2 — Student Dashboard & Experiment Catalog
- **Priority:** P0 | **Sprint:** Week 2 | **Depends on:** FE1-1, BE2-2 | **Collaborates with:** Tekleyesus Getachew
- **Objective:** Build the Student Dashboard displaying the 3 physics experiments with progress status (`Not Started`, `In Progress`, `Completed`), current step badge, and "Start / Resume Lab" actions.
- **Acceptance criteria:**
  - Accurately reflects student progress fetched from `GET /api/v1/progress/me`.

#### Task FE1-3 — Post-Lab Summary & Conceptual Quiz UI
- **Priority:** P0 | **Sprint:** Week 3 | **Depends on:** FE1-2, BE2-2 | **Collaborates with:** Tamirat Megersa, Tekleyesus Getachew
- **Objective:** Build the Post-Lab Summary & Conceptual Quiz view for students after completing all lab steps.
- **Acceptance criteria:**
  - Students can submit quiz answers and view the server-calculated final lab/quiz score, time spent, and mistake summary.
  - Quiz submission and result display use the agreed Progress API response contract.

---

### 4.4 Bontu Ayele — Frontend Dev 4 (Teacher Dashboard & Reports)

**Primary responsibility:** Teacher-facing dashboard and reporting experience using the existing teacher-restricted Reports API.

#### Task FE4-1 — Teacher Progress & Reports Dashboard UI
- **Priority:** P0 | **Sprint:** Week 3 | **Depends on:** FE1-1, BE2-3 | **Collaborates with:** Tekleyesus Getachew, Bekam Tilahun
- **Objective:** Build the teacher-only dashboard that consumes `GET /api/v1/reports/students` and presents student names, grade levels, per-experiment completion status, scores, time spent, and mistakes. Include useful loading, empty, error, and unauthorized states, plus filtering/sorting by student and experiment where supported by the API contract.
- **Acceptance criteria:**
  - Only authenticated teachers can access the dashboard through the existing role-protected route.
  - Report rows/cards display the fields returned by the agreed API contract without fabricating missing values.
  - Teacher can filter/sort by student and experiment using supported query parameters or client-side filtering of the returned dataset.
  - The dashboard is usable on desktop and mobile viewports and handles loading, empty, API-error, and `403` states.
  - API integration is verified with Tekleyesus; visual integration is coordinated with Bekam to reuse the shared app shell and design conventions.

---

### 4.5 Yishilgeta Shanbel — Frontend Dev 2 (2D Interactive Lab Canvas & Physics Simulation)

**Primary responsibility:** `React-Konva` interactive workspace, draggable components, virtual measurement instruments, and real-time physics equations for all 3 MVP experiments.

#### Task FE2-1 — Reusable `React-Konva` Lab Stage & Component Palette
- **Priority:** P0 | **Sprint:** Week 1 | **Depends on:** FE1-1 | **Collaborates with:** Tamirat Megersa
- **Objective:** Build the responsive `React-Konva` Stage container supporting both mouse and touch events, component drag-and-drop snapping, and the standardized `WorkspaceState` output hook.
- **Acceptance criteria:**
  - Stage scales responsively on mobile and desktop viewports and emits real-time `WorkspaceState` snapshots to the Guided State Machine.

#### Task FE2-2 — Ohm's Law Circuit Builder Canvas & Physics Engine
- **Priority:** P0 | **Sprint:** Week 2 | **Depends on:** FE2-1, BE2-1 | **Collaborates with:** Tamirat Megersa
- **Objective:** Implement draggable 9V/variable battery, resistors, switch, wires, virtual ammeter, and voltmeter; compute real-time current ($I = V/R$), voltage, and detect short circuits.
- **Acceptance criteria:**
  - Accurate $V, I, R$ readouts on virtual multimeters; short-circuit condition immediately flags `SHORT_CIRCUIT` in `WorkspaceState`.

#### Task FE2-3 — Simple Pendulum & Hooke's Law Canvases & Physics Engines
- **Priority:** P0 | **Sprint:** Week 2–3 | **Depends on:** FE2-1, BE2-1 | **Collaborates with:** Tamirat Megersa
- **Objective:** Implement (a) Simple Pendulum interactive length/mass/angle controls, smooth harmonic animation, and virtual stopwatch for period $T = 2\pi\sqrt{L/g}$; and (b) Hooke's Law spring, slotted masses, draggable virtual ruler for extension $\Delta x = mg/k$, and elastic limit check.
- **Acceptance criteria:**
  - Both simulations run at $\ge 30$ FPS on mid-range mobile devices and output accurate physical measurements to `WorkspaceState`.

---

### 4.6 Tamirat Megersa — Frontend Dev 3 (Step-by-Step Guided State Machine)

**Primary responsibility:** Step-tracker sidebar, state validation engine, progressive step unlocking, fallback Demo/Hint mode, and safe visual warning feedback modals.

#### Task FE3-1 — Guided State Machine Reducer & Step-Tracker Sidebar
- **Priority:** P0 | **Sprint:** Week 1–2 | **Depends on:** BE2-1 (JSON contract) | **Collaborates with:** Yishilgeta Shanbel
- **Objective:** Implement the state machine reducer that consumes `Experiment.steps[]` and live `WorkspaceState` from `React-Konva`, locks future steps, and renders the interactive Step-Tracker Sidebar.
- **Acceptance criteria:**
  - Students cannot skip ahead; completing a step's validation rule unlocks the next step with clear visual confirmation.

#### Task FE3-2 — Rule Validation Engine, Demo/Hint Mode & Safe Warning Modals
- **Priority:** P0 | **Sprint:** Week 2 | **Depends on:** FE3-1, FE2-2 | **Collaborates with:** Yishilgeta Shanbel
- **Objective:** Build numeric tolerance comparators, circuit/setup rule evaluators, the fallback **Demo/Hint** visual cue trigger, and safe warning modals (e.g., short-circuit warning, spring overload alert).
- **Acceptance criteria:**
  - Clicking "Demo/Hint" highlights the required component/action and increments `hintsUsed`.
  - Forbidden states trigger an immediate safe visual warning modal and dispatch mistake logging.

#### Task FE3-3 — Backend Progress Sync & Offline Retry Queue
- **Priority:** P0 | **Sprint:** Week 3 | **Depends on:** FE3-2, BE2-2 | **Collaborates with:** Tekleyesus Getachew, Bekam Tilahun
- **Objective:** Connect step completion, mistake events, elapsed timer, and resume hydration to `GET/POST /api/v1/progress/:experimentId`, including a lightweight `localStorage` retry queue for unstable mobile connections.
- **Acceptance criteria:**
  - Reloading mid-experiment restores canvas state and current step seamlessly; temporary network drops sync automatically once reconnected.

---

## 5. Shared Team Tasks

### Shared Task 1 — Schema & Step-Validation Contract Freeze
- **Participants:** All 6 developers | **Coordinator:** Elias Merga | **When:** End of Week 1
- **Verification:** `Experiment.steps[]` JSON and `WorkspaceState` interface are documented and agreed before parallel Week 2 coding.

### Shared Task 2 — End-to-End Integration & Low-Bandwidth QA
- **Participants:** All 6 developers | **Coordinators:** Elias Merga, Bekam Tilahun & Bontu Ayele | **When:** Week 3
- **Verification:** Complete student flow (Register -> All 3 Labs -> Quiz) and Teacher Report flow pass on Slow 3G throttling and mobile viewports.

---

## 6. Dependency Order

```text
Repo & Express/React Skeletons (Elias, Bekam)
        ↓
Auth APIs & Mongoose Schemas + Step JSON Contract (Elias, Tekleyesus)
        ↓
┌───────────────────────┬──────────────────────────┬─────────────────────────┐
│ Student App & Quiz UI │ Teacher Reports UI │ 2D Canvas & Physics Math │ Guided State Machine │
│ (Bekam)               │ (Bontu)             │ (Yishilgeta)             │ (Tamirat)             │
└───────────────────────┴──────────────────────────┴─────────────────────────┘
        ↓
Full-Stack Progress Sync & Teacher Reports Integration (Bekam, Bontu, Tekleyesus, Tamirat)
        ↓
Slow-3G / Mobile QA & Production Deployment (All)
```

---

## 7. Working Rules & Definition of Done

1. **Agree on shared contracts before changing them:** Never alter `Experiment.steps[]` keys or API payloads without notifying affected teammates.
2. **Continuous integration:** Merge small, tested PRs into `staging` every 2–3 days rather than waiting until the end of the sprint.
3. **Definition of Done:** A task is complete only when code is implemented, tested locally (including mobile viewport check for UI tasks), reviewed via Pull Request by at least one teammate, merged to `staging`, and updated in `task.md`.

---

## 8. Repository & Mentor Approval

- **Official repository:** https://github.com/SPEC-DEVELOPERS-ORG/virtuallab
- Store the four project Markdown documents in `docs/`.
- All feature branches are based on `staging`; Pull Requests target `staging`.
- **Mentor approval:** **@DevNaolAyana** must approve merges into `staging` and `main`, subject to branch protection.
