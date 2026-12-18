# VIrtualLab — Task Management & Implementation Plan

**Project:** VIrtualLab (Physics Virtual Laboratory — Version 1 MVP)  
**Project type:** Web Application (MERN Stack + 2D Interactive Canvas)  
**Version:** 1.1  
**Status:** Planning  
**Target milestone or release:** Version 1 MVP — 3-Week Sprint (Start: [TBD] – Target: [TBD])

---

## 1. Purpose

This document is the master implementation checklist for **VIrtualLab**. It defines the work required to plan, design, build, test, integrate, document, and deliver the Version 1 MVP platform.

### Project overview

Ethiopian high school students frequently lack access to physical science laboratories, limiting hands-on experimentation in Physics. **VIrtualLab** solves this by delivering a lightweight, mobile-friendly, browser-based virtual physics laboratory built on the MERN stack (`MongoDB`, `Express.js`, `React`, `Node.js`) and `React-Konva`. Using a **Guided Interactive Model**, students perform step-by-step virtual experiments on a 2D workspace with instant state validation, real-time physics calculations, safe error feedback (e.g., short-circuit warnings), and teacher visibility into student lab progress and reports.

### Product scope

**In scope (Version 1 MVP)**
- Role-based authentication (`Student` and `Teacher` roles) using JWT.
- Student Dashboard & Experiment Catalog featuring **3 core Physics experiments**:
  1. **Ohm's Law Circuit Builder**
  2. **Simple Pendulum**
  3. **Hooke's Law**
- 2D Interactive Lab Canvas built with `React-Konva` (draggable components, virtual measurement tools, real-time physics equations).
- Step-by-Step Guided State Machine with progressive step unlocking, fallback **Demo/Hint** mode, and safe visual warnings for circuit/setup mistakes.
- Persistent student progress tracking (completed steps, scores, time spent, mistakes made) stored in MongoDB Atlas.
- Post-lab summary/quiz view for students and a Teacher Progress/Reports view to monitor student lab completion and scores.
- Low-bandwidth, mobile-first responsive UI optimized for mid-range devices.

**Out of scope (Version 1 MVP)**
- 3D WebGL / heavy physics engines (Three.js, Unity WebGL).
- Chemistry and Biology laboratory modules (planned for future releases).
- Live video streaming or real-time multiplayer co-op labs.
- Offline-first PWA service worker sync (beyond lightweight bundle optimization).
- Custom experiment authoring UI for teachers (experiments are seeded via structured JSON in V1).

### Core project principle

> **Build a fast, lightweight, guided 2D physics laboratory that works reliably on low-bandwidth mobile connections while enforcing real conceptual understanding through step-by-step interactive validation.**

---

## 2. Status, Priority, and Ownership

### Task status

- `[ ]` Not started
- `[-]` In progress
- `[x]` Completed
- `[!]` Blocked
- `[?]` Needs a decision

### Priority

- **P0 — Critical:** Required for the agreed Version 1 MVP release.
- **P1 — High:** Important for a complete and reliable release.
- **P2 — Medium:** Valuable, but can follow core functionality.
- **P3 — Low:** Optional improvement or future work.

### Task ownership

Every task has one accountable owner from the **VIrtualLab** engineering team:
- **Elias Merga** — Technical Lead / Document Owner & Backend Dev 1 (Auth, Core API & Architecture)
- **Tekleyesus Getachew** — Backend Dev 2 (Experiment Engine, Rules JSON & Progress Tracking)
- **Bekam Tilahun** — Frontend Dev 1 (App Shell, Routing, Auth UI, Student Dashboard/Catalog, Post-Lab Summary & Conceptual Quiz UI)
- **Bontu Ayele** — Frontend Dev 4 (Teacher Dashboard & Reports UI)
- **Yishilgeta Shanbel** — Frontend Dev 2 (2D Interactive Lab Canvas & Physics Simulation Engine)
- **Tamirat Megersa** — Frontend Dev 3 (Step-by-Step Guided State Machine, Validation & Feedback Modals)

---

## 3. Phase 0 — Project Foundation

- [ ] **P0** Create the GitHub repository (`https://github.com/SPEC-DEVELOPERS-ORG/virtuallab`) and configure branch protection (`main` and `staging`). *(Owner: Elias Merga)*
- [ ] **P0** Add `README.md`, `task.md`, `system_design_architecture.md`, `team_assignments.md`, and `git-workflow.md` to `/docs`. *(Owner: Elias Merga)*
- [ ] **P0** Add `.gitignore` and `.env.example` for `backend/`, `dashboard/`, and `frontend/`. *(Owner: Elias Merga)*
- [ ] **P1** Configure ESLint, Prettier, and npm scripts across frontend and backend. *(Owner: Elias Merga & Bekam Tilahun)*
- [ ] **P0** Initialize the Node.js/Express backend (`backend/`) and connect to MongoDB Atlas. *(Owner: Elias Merga)*
- [ ] **P0** Initialize the React + Vite + Tailwind CSS + `React-Konva` frontend (`frontend/`). *(Owner: Bekam Tilahun)*
- [ ] **P0** Establish shared JSON schemas and validation rules for the 3 experiments. *(Owner: Tekleyesus Getachew & Tamirat Megersa)*

### Suggested repository structure

```text
virtuallab/
├── frontend/                   # Student-facing React + Tailwind CSS + React-Konva app
│   ├── public/
│   ├── src/
│   │   ├── api/                # Axios/Fetch API client & interceptors
│   │   ├── components/         # Shared UI, modals, navbars, layout
│   │   ├── context/            # Auth & Lab state providers
│   │   ├── features/
│   │   │   ├── auth/           # Login, Register, ProtectedRoute
│   │   │   ├── dashboard/      # Student Catalog & Teacher Progress/Reports
│   │   │   ├── canvas/         # React-Konva stage, draggables, physics math
│   │   │   └── stateMachine/   # Step tracker, rule validator, hints, warnings
│   │   ├── pages/              # Route-level views
│   │   └── utils/              # Physics formulas, formatting helpers
│   ├── .env.example
│   └── package.json
├── backend/                    # Node.js + Express + Mongoose API
│   ├── config/                 # DB connection, env config
│   ├── controllers/            # Auth, User, Experiment, Progress controllers
│   ├── middleware/             # JWT auth, RBAC, error handler, validation
│   ├── models/                 # User, Experiment, StudentProgress schemas
│   ├── routes/                 # /api/v1/auth, /experiments, /progress
│   ├── seed/                   # Seed JSON for Ohm's Law, Pendulum, Hooke's Law
│   ├── .env.example
│   └── package.json
├── dashboard/                  # Teacher Reports portal (or scaffolded alongside frontend)
│   └── README.md                # Dashboard scaffold notes (if not yet implemented)
├── docs/                       # Project documentation
│   ├── task.md
│   ├── system_design_architecture.md
│   ├── team_assignments.md
│   └── git-workflow.md
├── .gitignore
└── README.md
```

---

## 4. Phase 1 — Research & Product Definition

### Problem and user research

- [x] **P0** Describe the problem: Lack of physical physics lab equipment in Ethiopian secondary schools. *(Owner: Elias Merga)*
- [x] **P0** Identify target users: Ethiopian high school students (Grades 9–12) and Physics teachers. *(Owner: Elias Merga)*
- [x] **P0** Define technical constraints: Low-bandwidth mobile data, mid-range smartphones/laptops, zero heavy 3D WebGL. *(Owner: Elias Merga)*
- [ ] **P1** Define Ethiopian high school curriculum alignment for Ohm's Law ($V = IR$), Simple Pendulum ($T = 2\pi\sqrt{L/g}$), and Hooke's Law ($F = -kx$). *(Owner: Tekleyesus Getachew & Yishilgeta Shanbel)*
- [ ] **P1** Define measurable MVP success criteria (bundle size < 500 KB gzipped initial load, API response < 300 ms, smooth 30–60 FPS 2D canvas on mid-range devices). *(Owner: Elias Merga)*

---

## 5. Phase 2 — Product Planning & UX

### User journey (Student & Teacher)

```text
Student logs in (JWT)
    ↓
Selects Physics Experiment from Catalog (Ohm's Law / Simple Pendulum / Hooke's Law)
    ↓
Reads Step 1 Goal in Step-Tracker Sidebar
    ↓
Interacts with 2D React-Konva Canvas (drags components, adjusts sliders, measures)
    ↓
State Machine validates action against step rules
    ├── Invalid / Unsafe (e.g., short circuit) → Safe visual warning + mistake logged
    ├── Stuck → Student clicks "Demo/Hint" button for guided cue
    └── Valid → Step unlocks next step & syncs progress to backend
    ↓
Completes all steps → Views Post-Lab Summary & Quiz Score
    ↓
Teacher logs in → Views Student Lab Progress, Scores, Time Spent & Mistakes Report
```

### Product and UX tasks

- [ ] **P0** Define mobile-first responsive wireframes for Auth, Student Catalog, Split-Screen Lab Workspace (Canvas + Step Sidebar), and Post-Lab Summary/Quiz. *(Owner: Bekam Tilahun)*
- [ ] **P0** Define the Teacher Dashboard & Reports wireframe, including student/experiment filters, progress summaries, and responsive report table/cards. *(Owner: Bontu Ayele; shared app-shell coordination: Bekam Tilahun)*
- [ ] **P0** Define visual warning states (short-circuit spark/alert banner, out-of-bounds spring stretch warning) and Demo/Hint overlay cues. *(Owner: Tamirat Megersa & Yishilgeta Shanbel)*
- [ ] **P1** Define loading skeletons, network-retry banners (for intermittent mobile data), and empty states. *(Owner: Bekam Tilahun)*

---

## 6. Phase 3 — Architecture & Technical Design

- [x] **P0** Select Modular Monolith Client-Server architecture (React SPA + Express REST API + MongoDB Atlas). *(Owner: Elias Merga)*
- [x] **P0** Finalize technology choices (`React-Konva`, `Tailwind CSS`, `Node.js/Express`, `MongoDB Atlas/Mongoose`, `JWT`). *(Owner: Elias Merga)*
- [ ] **P0** Finalize Mongoose schemas (`User`, `Experiment`, `StudentProgress`) and step-validation JSON contract. *(Owner: Elias Merga & Tekleyesus Getachew)*
- [ ] **P0** Review and approve `system_design_architecture.md` across all 6 team members before Week 2 coding begins. *(Owner: All)*

---

## 7. Phase 4 — Data Model & Shared Contracts

- [ ] **P0** Implement `User` Mongoose schema (`name`, `email`, `passwordHash`, `role: ['student', 'teacher']`, `gradeLevel`, `school`). *(Owner: Elias Merga)*
- [ ] **P0** Implement `Experiment` Mongoose schema (`slug`, `title`, `category`, `difficulty`, `objectives`, `canvasConfig`, `steps[]`, `quizQuestions[]`). *(Owner: Tekleyesus Getachew)*
- [ ] **P0** Implement `StudentProgress` Mongoose schema (`studentId`, `experimentId`, `status`, `currentStep`, `completedSteps[]`, `mistakes[]`, `hintsUsed`, `timeSpentSeconds`, `quizScore`, `labScore`). *(Owner: Tekleyesus Getachew)*
- [ ] **P0** Publish seed JSON definitions for **Ohm's Law**, **Simple Pendulum**, and **Hooke's Law** so frontend and backend share identical step rule IDs and target tolerances. *(Owner: Tekleyesus Getachew & Tamirat Megersa)*

---

## 8. Phase 5 — Core Business Logic & Physics Simulation

- [ ] **P0** Implement **Ohm's Law Circuit Builder** physics & topology rules:
  - Series/parallel node snapping (9V/variable DC battery, resistor, switch, ammeter, voltmeter, wires).
  - Real-time calculation of current $I = V / R$ and voltage drop.
  - Short-circuit detection ($R \approx 0$ across battery terminals) triggering safe visual warning. *(Owner: Yishilgeta Shanbel)*
- [ ] **P0** Implement **Simple Pendulum** physics & measurement rules:
  - Adjustable string length $L$, bob mass $m$, and release angle $\theta_0$ ($\le 15^\circ$ small-angle approximation).
  - Real-time harmonic oscillation $\theta(t) = \theta_0 \cos(\sqrt{g/L}\,t)$ and virtual stopwatch timing for period $T = 2\pi\sqrt{L/g}$. *(Owner: Yishilgeta Shanbel)*
- [ ] **P0** Implement **Hooke's Law** physics & measurement rules:
  - Interactive spring constant $k$, slotted masses $m$, and draggable virtual ruler.
  - Real-time extension $\Delta x = mg / k$ and elastic limit warning if overloaded. *(Owner: Yishilgeta Shanbel)*
- [ ] **P0** Implement Guided Step State Machine engine:
  - Evaluates canvas state snapshots against backend step validation rules (with numeric tolerance margins).
  - Unlocks next step, logs mistake events, and triggers Demo/Hint animations. *(Owner: Tamirat Megersa)*

---

## 9. Phase 6 — Backend / Core Services

- [ ] **P0** Initialize Express server with `helmet`, `cors`, `morgan`, `compression` (gzip for low bandwidth), and centralized error handler. *(Owner: Elias Merga)*
- [ ] **P0** Configure MongoDB Atlas connection with retry logic and environment validation. *(Owner: Elias Merga)*
- [ ] **P0** Implement JWT Auth endpoints (`POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`) and RBAC middleware (`requireRole('student' | 'teacher')`). *(Owner: Elias Merga)*
- [ ] **P0** Implement Experiment CRUD & seed endpoints (`GET /api/v1/experiments`, `GET /api/v1/experiments/:slug`, `POST /api/v1/experiments` [Teacher]). *(Owner: Tekleyesus Getachew)*
- [ ] **P0** Implement Student Progress & Teacher Report endpoints (`GET /api/v1/progress/me`, `GET /api/v1/progress/:experimentId`, `POST /api/v1/progress/:experimentId/step`, `POST /api/v1/progress/:experimentId/complete`, `GET /api/v1/reports/students` [Teacher]). *(Owner: Tekleyesus Getachew)*

---

## 10. Phase 7 — Frontend / Client Application

- [ ] **P0** Configure React Router, Auth Context, Axios API client, and responsive mobile-first App Shell. *(Owner: Bekam Tilahun)*
- [ ] **P0** Build Login, Registration (with Student/Teacher role selector), and Student Profile views. *(Owner: Bekam Tilahun)*
- [ ] **P0** Build Student Dashboard & Experiment Catalog (showing completion badges, best scores, and resume button). *(Owner: Bekam Tilahun)*
- [ ] **P0** Build Post-Lab Summary & Conceptual Quiz view (displays lab score, time spent, mistakes breakdown, and submits quiz). *(Owner: Bekam Tilahun)*
- [ ] **P0** Build Teacher Progress & Lab Reports Dashboard (teacher-only view with student/experiment filters, completion status, scores, time spent, and mistakes). *(Owner: Bontu Ayele; API integration: Tekleyesus Getachew; shared shell coordination: Bekam Tilahun)*
- [ ] **P0** Build `React-Konva` Lab Workspace Stage with responsive scaling, touch + mouse support, and component palette for all 3 experiments. *(Owner: Yishilgeta Shanbel)*
- [ ] **P0** Build Step-Tracker Sidebar, Demo/Hint visual guide overlay, and Safe Error Warning Modal/Toast system. *(Owner: Tamirat Megersa)*

---

## 11. Phase 8 — Testing, Integration & Quality Review

- [ ] **P0** Unit test physics calculation helpers (Ohm's Law, Pendulum period, Hooke's Law extension) and step-rule validators. *(Owner: Yishilgeta Shanbel & Tamirat Megersa)*
- [ ] **P0** API integration tests for Auth, RBAC, Experiment retrieval, Progress saving/resuming, and Teacher Reports. *(Owner: Elias Merga & Tekleyesus Getachew)*
- [ ] **P0** End-to-end integration of React-Konva canvas + Step State Machine + Express/MongoDB Atlas APIs. *(Owner: All)*
- [ ] **P0** Low-bandwidth & mobile viewport testing (Chrome DevTools Slow 3G throttling & 360px–1440px viewports). *(Owner: Bekam Tilahun, Bontu Ayele & Tamirat Megersa)*

---

## 12. Phase 9 — Deployment & Documentation

- [ ] **P0** Configure production environment variables on hosting providers (`[Frontend Host — TBD]`, `[Backend Host — TBD]`) and MongoDB Atlas IP/network access. *(Owner: Elias Merga)*
- [ ] **P0** Run seed script on production MongoDB Atlas cluster to populate the 3 physics experiments. *(Owner: Tekleyesus Getachew)*
- [ ] **P0** Verify end-to-end deployed smoke tests (Register -> Run all 3 labs -> View Teacher Report). *(Owner: All)*
- [ ] **P1** Finalize `README.md` setup instructions, API reference, and known V1 limitations. *(Owner: Elias Merga)*

---

## 13. MVP / First Release Definition

**Version 1 MVP must include:**
- [ ] JWT Authentication supporting `Student` and `Teacher` roles.
- [ ] All 3 interactive 2D Physics experiments (**Ohm's Law**, **Simple Pendulum**, **Hooke's Law**) built with `React-Konva`.
- [ ] Step-by-step guided unlocking, fallback **Demo/Hint** mode, and safe mistake warnings (e.g., short-circuit alert).
- [ ] Persistent save/resume progress, mistake logging, and quiz scoring in MongoDB Atlas.
- [ ] Teacher dashboard to view student lab progress, scores, time spent, and mistakes.
- [ ] Mobile-responsive, low-bandwidth optimized deployment.

**Not included in Version 1 MVP:**
- [ ] 3D simulations, non-Physics subjects, real-time multiplayer, or custom teacher lab builder UI.

---

## 14. Decision Gates

### Gate 1 — Architecture & Contracts (End of Week 1)
- [ ] MongoDB schemas (`User`, `Experiment`, `StudentProgress`) and REST API contracts agreed.
- [ ] Step-validation JSON format finalized for all 3 experiments.
- [ ] Express + MongoDB Atlas skeleton and React + `React-Konva` shell running locally.

### Gate 2 — Core Engine & Physics Labs (End of Week 2)
- [ ] Auth & Experiment/Progress APIs functional with seeded data.
- [ ] `React-Konva` canvas interactions working for Ohm's Law, Simple Pendulum, and Hooke's Law.
- [ ] Guided State Machine validating steps locally.

### Gate 3 — Full Integration, Teacher Reports & Release Readiness (End of Week 3)
- [ ] Frontend canvas & state machine persisted to backend progress APIs (save/resume works).
- [ ] Post-lab quiz and Teacher Progress/Reports view operational.

### Release checklist (completed within Gate 3, End of Week 3)
- [ ] Slow-3G bandwidth and mobile device QA passed.
- [ ] Production deployment verified and seeded.
- [ ] Documentation updated and signed off by Technical Lead.

---

## 15. Repository & Merge Approval

- **Official repository:** https://github.com/SPEC-DEVELOPERS-ORG/virtuallab
- Keep `task.md`, `system_design_architecture.md`, `team_assignments.md`, and `git-workflow.md` inside `docs/`.
- Required top-level scaffold: `backend/`, `dashboard/`, `frontend/`, and `docs/`, plus `.gitignore` and `README.md`.
- Feature branches must branch from `staging` and open Pull Requests targeting `staging`.
- **Mentor approval:** Obtain **@DevNaolAyana** approval before merging into `staging` or `main`; comply with branch protection.
