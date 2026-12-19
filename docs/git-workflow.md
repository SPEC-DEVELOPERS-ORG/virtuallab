# VIrtualLab — Git Workflow & Collaboration Standard

**Project:** VIrtualLab (Version 1 MVP)  
**Repository:** `https://github.com/SPEC-DEVELOPERS-ORG/virtuallab`  
**Version:** 1.2  
**Last updated:** 2026-12-17

---

## 1. Purpose

This document defines how the 6-developer **VIrtualLab** team (`Elias Merga`, `Tekleyesus Getachew`, `Bekam Tilahun`, `Bontu Ayele`, `Yishilgeta Shanbel`, `Tamirat Megersa`) uses Git and GitHub to collaborate safely, prevent merge conflicts, and keep the MVP buildable at all times.

---

## 2. Repository Layout and Branch Structure

The repository is a monorepo with three apps that share **one backend**:

```text
virtuallab/
├── backend/     # database, auth, APIs, core business logic
├── dashboard/   # admin app, with its own .env
└── frontend/    # user app, with role-based access control
```

`dashboard/` and `frontend/` both call the same backend through the API URL in their own `.env`. Never build a second backend.

```text
main                        # Stable branch (protected)
└── staging                 # Default integration branch (protected)
    ├── elias/task_name
    ├── tekleyesus/task_name
    ├── bekam/task_name
    ├── bontu/task_name
    ├── yishilgeta/task_name
    └── tamirat/task_name
```

### Branch Rules
- **`main`**: Mentors update it from `staging`. Nobody pushes to it directly.
- **`staging`**: Every change arrives through a Pull Request. Must remain buildable (`npm run build` passes).
- **Personal branches**: One per task, created off the latest `staging`.
- Force pushing is turned off on `main` and `staging`.

---

## 3. Branch Naming Convention

Use `yourname/task`: your name, a slash, then the task. This applies to features, fixes, and docs alike. There are no `feature/be-`, `feature/fe-`, `fix/`, or `docs/` branch prefixes; the commit type says what kind of change it is.

| Developer | Area | Examples |
|---|---|---|
| Elias Merga | Backend (Lead) | `elias/jwt_auth`, `elias/seed_experiments` |
| Tekleyesus Getachew | Backend | `tekleyesus/progress_api`, `tekleyesus/cors_origin` |
| Bekam Tilahun | Frontend | `bekam/app_shell`, `bekam/post_lab_quiz` |
| Bontu Ayele | Frontend | `bontu/teacher_dashboard`, `bontu/teacher_reports` |
| Yishilgeta Shanbel | Frontend | `yishilgeta/ohms_law_canvas` |
| Tamirat Megersa | Frontend | `tamirat/state_machine` |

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

The examples use `elias/jwt_auth`; swap in your own name and task.

**Start a task**
```bash
git checkout staging
git pull origin staging
git checkout -b elias/jwt_auth
```

**Set up the app you are working in** (`backend/`, `frontend/`, or `dashboard/`)
```bash
cd backend
cp .env.example .env   # fill in real values
npm install
npm run dev
```

**Commit and push** (from the repository root)
```bash
cd ..
git add .
git status             # check that no .env or node_modules is staged
git commit -m "feat(auth): implement JWT login"
git push -u origin elias/jwt_auth
```

**Update from `staging`** at least once a day, and always before opening or updating a PR
```bash
git checkout elias/jwt_auth
git fetch origin
git merge origin/staging
git push
```

**If there is a conflict**
```bash
git status             # lists conflicted files
# edit each file and remove the <<<<<<<, =======, >>>>>>> markers
git add <file>
git commit
git push
# or cancel the merge and start over:
git merge --abort
```
If you are unsure which version to keep, ask the other author or a mentor.

**After your PR is merged**
```bash
git checkout staging
git pull origin staging
git branch -d elias/jwt_auth
```

---

## 6. Pull Request (PR) & Code Review Assignments

1. Open every PR into **`staging`**, never into `main`:
   ```bash
   gh pr create --base staging --fill
   ```
2. Every PR needs **at least 1 approval from someone other than the author**, with all comments resolved. A mentor approves and merges it with a merge commit:
   ```bash
   gh pr merge <number> --merge
   ```
3. Ensure no `.env` files, secrets, `node_modules/`, or build output are committed.
4. Keep each PR small and focused on one thing. Push review fixes to the same branch.

### Cross-Team Review Matrix

These peer reviews come in addition to mentor approval (Section 9).

| Author | Primary Reviewer | Secondary / Integration Reviewer |
|---|---|---|
| **Elias Merga** (Backend Dev 1 / Lead) | Tekleyesus Getachew | Bekam Tilahun (for Auth API contracts) |
| **Tekleyesus Getachew** (Backend Dev 2) | Elias Merga | Tamirat Megersa (for Step JSON & Progress APIs) |
| **Bekam Tilahun** (Frontend Dev 1) | Tamirat Megersa | Elias Merga (for Auth & student flow integration) |
| **Bontu Ayele** (Frontend Dev 4) | Bekam Tilahun | Tekleyesus Getachew (for Teacher Reports API integration) |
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

To prevent merge conflicts and secret leaks across the 6-person team:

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

**`frontend/.env.example`** and **`dashboard/.env.example`**
```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

---

## 8. Updating `main` and Release Tagging

When `staging` is stable, a **mentor** brings `main` up to date:

```bash
git checkout staging && git pull origin staging
git checkout main && git pull origin main
git merge --ff-only origin/staging
git push origin main
```

Milestone tags, coordinated by **Elias Merga** (Technical Lead) after `main` is updated:

```text
v0.1.0 — Week 1: Foundation, Auth & Schemas
v0.2.0 — Week 2: Core APIs, 2D Canvases & Guided State Machine
v1.0.0 — Week 3: Integration, Teacher Reports, QA & VIrtualLab V1 MVP Release
```

---

## 9. Repository & Mentor Approval

- **Official repository:** https://github.com/SPEC-DEVELOPERS-ORG/virtuallab
- Keep all four project documents in `docs/`.
- All Pull Requests target `staging`; `main` is updated only by mentors.
- **Mentor approval:** Obtain review/approval from **@DevNaolAyana** before merging into `staging` or `main`. Do not merge without the required mentor approval and repository branch-protection checks.
