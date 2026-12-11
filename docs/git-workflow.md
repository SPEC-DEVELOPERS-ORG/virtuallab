# VIrtualLab — Git Workflow & Collaboration Standard

**Project:** VIrtualLab (Version 1 MVP)  
**Repository:** `https://github.com/SPEC-DEVELOPERS-ORG/virtuallab`  
**Version:** 1.0  
**Last updated:** 2026-12-01

---

## 1. Purpose

This document defines how the 5-developer **VIrtualLab** team (`Elias Merga`, `Tekleyesus Getachew`, `Bekam Tilahun`, `Yishilgeta Shanbel`, `Tamirat Megersa`) uses Git and GitHub to collaborate safely, prevent merge conflicts, and keep the MVP buildable at all times.

---

## 2. Branch Structure

```text
main                        # Production-ready, stable release branch (protected)
└── staging                 # Active sprint integration branch (protected)
    ├── feature/be-...      # Backend features (Elias, Tekleyesus)
    ├── feature/fe-...      # Frontend features (Bekam, Yishilgeta, Tamirat)
    ├── fix/...             # Bug fixes
    └── docs/...            # Documentation updates
```

### Branch Rules
- **`main`**: Only receives merges from `staging` (or verified `fix/...` hotfixes) at sprint milestones. Never push directly to `main`.
- **`staging`**: Default base branch for all feature Pull Requests during the 3-week MVP sprint. Must remain buildable (`npm run build` passes).
- **Feature branches**: Created off the latest `staging` for each task.

---

## 3. Branch Naming Convention

Use lowercase kebab-case with clear backend (`be`) or frontend (`fe`) prefixes:

| Prefix | Owner / Area | Examples |
|---|---|---|
| `feature/be-` | Backend (`Elias`, `Tekleyesus`) | `feature/be-jwt-auth`, `feature/be-progress-api`, `feature/be-seed-experiments` |
| `feature/fe-` | Frontend (`Bekam`, `Yishilgeta`, `Tamirat`) | `feature/fe-app-shell`, `feature/fe-ohms-law-canvas`, `feature/fe-state-machine` |
| `fix/` | Any developer | `fix/fe-short-circuit-modal`, `fix/be-cors-origin` |
| `docs/` | Any developer | `docs/update-api-contracts` |

---

## 4. Commit Convention

Follow Conventional Commits (`type(scope): short description`):

```text
feat(auth): implement JWT login and role middleware
feat(canvas): add Ohm's Law resistor and battery snapping
feat(state-machine): add step validation and demo hint trigger
feat(progress): add save and resume experiment endpoint
fix(pendulum): correct small-angle period calculation
docs(architecture): update StudentProgress schema fields
```

Allowed types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`.

---

## 5. Daily Workflow & Keeping Branches Updated

Start each task from the latest `staging`:

```bash
git switch staging
git pull origin staging
git switch -c feature/fe-your-feature
```

Before opening a Pull Request, sync your branch with `staging` to resolve any conflicts locally:

```bash
git fetch origin
git merge origin/staging
```

---

## 6. Pull Request (PR) & Code Review Assignments

1. Open all feature PRs targeting **`staging`** (never directly to `main` during feature work).
2. Every PR requires **at least 1 approving review** before merging (use **Squash and merge** to keep `staging` history clean).
3. Ensure no `.env` files, secrets, or `node_modules/` are staged.

### Cross-Team Review Matrix

| Author | Primary Reviewer | Secondary / Integration Reviewer |
|---|---|---|
| **Elias Merga** (Backend Dev 1 / Lead) | Tekleyesus Getachew | Bekam Tilahun (for Auth API contracts) |
| **Tekleyesus Getachew** (Backend Dev 2) | Elias Merga | Tamirat Megersa (for Step JSON & Progress APIs) |
| **Bekam Tilahun** (Frontend Dev 1) | Tamirat Megersa | Elias Merga (for Auth & Reports integration) |
| **Yishilgeta Shanbel** (Frontend Dev 2) | Tamirat Megersa | Bekam Tilahun |
| **Tamirat Megersa** (Frontend Dev 3) | Yishilgeta Shanbel | Tekleyesus Getachew (for Progress sync) |

### PR Description Template

```markdown
## What
Brief summary of the changes implemented.

## Related Task
Refers to Task ID in `team_assignments.md` (e.g., FE2-2).

## Testing Done
- [ ] Tested locally on desktop and mobile (`360px`) viewport
- [ ] Verified API / state transitions without console errors
- [ ] Confirmed no secrets or `.env` files committed
```

---

## 7. Environment Variable (`.env`) & Conflict Prevention

To prevent merge conflicts and secret leaks across the 5-person team:

1. **Never commit `.env` files.** Both `frontend/.env`, `dashboard/.env`, and `backend/.env` are listed in `.gitignore`.
2. **Maintain `.env.example` templates:** Only commit placeholder keys (`backend/.env.example`, `frontend/.env.example`, and `dashboard/.env.example`).
3. **Coordinate shared files:** Notify the team in chat before modifying `package.json`, `backend/models/*`, `backend/seed/*`, or shared frontend state interfaces (`WorkspaceState`).

### Required `.env.example` Templates

**`backend/.env.example`**
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/virtuallab?retryWrites=true&w=majority
JWT_SECRET=replace_with_strong_random_secret
JWT_EXPIRES_IN=24h
CLIENT_URL=http://localhost:5173
```

**`frontend/.env.example`**
```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

---

## 8. Release Tagging

At the end of each sprint week, **Elias Merga** (Technical Lead) merges `staging` into `main` after verifying the build and tags the milestone:

```text
v0.1.0 — Week 1: Foundation, Auth & Schemas
v0.2.0 — Week 2: Core APIs, 2D Canvases & Guided State Machine
v1.0.0 — Week 3: Integration, Teacher Reports, QA & VIrtualLab V1 MVP Release
```

---

## 9. Repository & Mentor Approval

- **Official repository:** https://github.com/SPEC-DEVELOPERS-ORG/virtuallab
- Keep all four project documents in `docs/`.
- Pull Requests for feature work target `staging`; `main` is reserved for approved release merges.
- **Mentor approval:** Obtain review/approval from **@DevNaolAyana** before merging into `staging` or `main`. Do not merge without the required mentor approval and repository branch-protection checks.
