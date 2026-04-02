# Dashboard Architecture

## Overview

Express server that serves a single-page dashboard + REST API for data.

```
Client (browser)
  ↕ HTTP
Express Server (port 5500)
  ├── GET /              → serves index.html
  ├── GET /api/data      → returns aggregated dashboard data
  ├── POST /api/validate → persists validation state
  └── GET /api/health    → health check for Vercel

Data Pipeline (runs on demand or interval)
  ├── GitHub API → PR pipeline, branch health
  ├── .brain/state/ → agent activity (per registered project)
  ├── gitleaks → security scan results
  └── projects.json → project registry
```

## Data Flow

1. `generate-data.ts` reads from all sources, writes `dashboard-data.json`
2. Server reads `dashboard-data.json` and serves via `/api/data`
3. Frontend fetches `/api/data` on load and every 30 seconds
4. Validation state persists to `validation-state.json` via POST

## Tech Stack

- TypeScript + Express (server)
- Single-file HTML + CSS + JS (frontend)
- GitHub CLI (`gh`) for repo data
- Deployed to Vercel (serverless functions)
