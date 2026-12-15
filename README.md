# VirtualLab

An interactive **2D virtual Physics laboratory** for Ethiopian high school students.

## Overview

VirtualLab lets students explore physics concepts through hands-on, browser-based simulations:

- **Interactive experiments** â€” simulate physics setups in an interactive 2D environment.
- **Guided learning** â€” experiments aligned with the high school curriculum.
- **Visualization** â€” see forces, motion, and measurements in real time.
- **Accounts & roles** â€” role-based access for students, teachers, and admins.

## Status

Early development â€” structure and features are being defined.

## Getting Started

Setup and usage instructions will be added as the project evolves.

## Maintained by

[SPEC Developers](https://github.com/SPEC-DEVELOPERS-ORG)

## Project Structure

This project is organized as a monorepo with three applications sharing one centralized backend:

- `backend/` â€” Database, authentication, shared services, APIs, and core business logic.
- `dashboard/` â€” Administrative dashboard.
- `frontend/` â€” User-facing application with role-based access control.
- `docs/` â€” Project documentation.

The dashboard and frontend both connect to the same backend. Do not create separate backends for them.

Mentors initialize each of the three applications and keep the implementation clean.

## Documentation

See the `docs/` directory for project architecture, team assignments, task planning, and Git workflow.
