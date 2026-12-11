# VirtualLab

An interactive **2D virtual Physics laboratory** for Ethiopian high school students.

## Overview

VirtualLab lets students explore physics concepts through hands-on, browser-based simulations:

- **Interactive experiments** — simulate physics setups in an interactive 2D environment.
- **Guided learning** — experiments aligned with the high school curriculum.
- **Visualization** — see forces, motion, and measurements in real time.
- **Accounts & roles** — role-based access for students, teachers, and admins.

## Status

🚧 Early development — structure and features are being defined.

## Getting Started

Setup and usage instructions will be added as the project evolves.

## Maintained by

[SPEC Developers](https://github.com/SPEC-DEVELOPERS-ORG)

## Project Structure

This project is organized as a monorepo with three applications sharing **one** centralized backend:

```
virtuallab/
├── backend/     # Database, auth, shared services, APIs, core business logic (single source of truth)
├── dashboard/   # Admin dashboard — own env config, administrative operations
└── frontend/    # User-facing app — user interactions and role-based access control (RBAC)
```

> **Important:** The dashboard and frontend both connect to the **same** backend. Do not create separate backends for them.

Mentors initialize each of the three applications and keep the implementation clean.
