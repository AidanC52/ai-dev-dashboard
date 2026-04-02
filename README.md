# AI Dev Team Dashboard

Real-time command center for monitoring AI agent development teams across multiple projects.

## Overview

The dashboard provides a unified view into project status, agent team structure, PR pipeline stages, and task execution health. Track ArrangementStrategy test coverage, phase progress, in-game validation gates, and team velocity — all in one place.

## Features

1. **Project Registry** — View all managed projects with phase, repo link, and local path
2. **PR Pipeline** — Track pull requests across dev, Staging, and main branches with merge history
3. **Strategy Coverage** — Real-time test pass rates for ArrangementStrategy implementations
4. **Architecture Sync** — Compare `.brain/` memory files against AGENTS.md for decision consistency
5. **In-Game Validation Queue** — Persist and track Factorio blueprint testing checkboxes
6. **Agent Team Structure** — View defined agent roles (Backend Dev, DevOps, Docs, Frontend) and responsibilities
7. **System Health** — CI/CD status, build times, and recent deployment activity

## Quick Start

```bash
# Install dependencies
npm install

# Start development server (watches src/, auto-reload)
npm run dev

# Open http://localhost:5500
```

## Configuration

### projects.json

Register projects in `projects.json`:

```json
[
  {
    "name": "factorio-blueprint-mcp",
    "repo": "AidanC52/factorio-blueprint-mcp",
    "path": "C:\\Users\\coola\\OneDrive\\Documents\\Codex",
    "phase": "Phase 2b — ArrangementStrategy Engine"
  }
]
```

### Environment Variables

Create `.env` from `.env.example`:

```
VERCEL_TOKEN=your-vercel-token
GITHUB_TOKEN=your-github-token
PORT=5500
```

## Deployment

Deploy to Vercel with one push:

```bash
git push origin main
# Vercel auto-deploys via GitHub action
```

Or manually:

```bash
npm run build
npx vercel deploy --prod
```

## Architecture

- **Frontend:** Single-file HTML + CSS + JS (no build step)
- **Backend:** Express.js, serves dashboard + data API
- **Data Pipeline:** Five sources — PR list, Codex prompts, architecture decisions, strategy test coverage, validation state
- **State:** Validation checkboxes persist to `validation-state.json`

## API Documentation

The dashboard exposes a REST API for programmatic access and integrations. All endpoints return JSON.

### GET /api/data

Fetch complete dashboard data (all panels).

**Request:**
```bash
curl http://localhost:5500/api/data
```

**Response:**
```json
{
  "projects": [
    {
      "name": "factorio-blueprint-mcp",
      "repo": "AidanC52/factorio-blueprint-mcp",
      "path": "C:\\Users\\coola\\OneDrive\\Documents\\Codex",
      "phase": "Phase 2b — ArrangementStrategy Engine"
    }
  ],
  "pullRequests": [
    {
      "number": 42,
      "title": "Add DualInputCenterlineStrategy",
      "branch": "feature/dual-input",
      "status": "merged",
      "mergedAt": "2026-04-01T14:23:00Z"
    }
  ],
  "strategyCoverage": {
    "gear": { "pass": 8, "fail": 0, "total": 8 },
    "cable": { "pass": 9, "fail": 1, "total": 10 }
  },
  "architectureSync": {
    "coverage": 92,
    "missingDecisions": ["rate-limiting"]
  },
  "validationQueue": [
    {
      "prNumber": 42,
      "featureName": "DualInputCenterlineStrategy",
      "status": "pending",
      "checklist": { "in_game_tested": false, "verified": false }
    }
  ],
  "agentTeam": [
    {
      "role": "Backend Dev",
      "skills": ["Go", "SQL", "REST APIs"],
      "current_task": "ArrangementStrategy solver"
    }
  ],
  "systemHealth": {
    "ciStatus": "passing",
    "lastBuild": "2026-04-02T10:15:00Z",
    "buildTime": 145
  }
}
```

**Rate Limit:** 100 requests/minute per IP

---

### POST /api/validate

Record in-game validation state for a PR.

**Request:**
```bash
curl -X POST http://localhost:5500/api/validate \
  -H "Content-Type: application/json" \
  -d '{
    "prNumber": 42,
    "checklist": {
      "in_game_tested": true,
      "verified": true
    },
    "verdict": "pass"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Validation recorded for PR #42",
  "savedAt": "2026-04-02T14:30:00Z"
}
```

**Fields:**
- `prNumber` (number, required) — GitHub PR number
- `checklist` (object) — Checkbox states (keys: `in_game_tested`, `verified`, etc.)
- `verdict` (string, optional) — "pass", "fail", or "pending"

**Rate Limit:** 10 requests/minute per IP (sensitive endpoint)

---

### GET /api/health

Server health and status.

**Request:**
```bash
curl http://localhost:5500/api/health
```

**Response:**
```json
{
  "status": "ok",
  "uptime": 3600,
  "timestamp": "2026-04-02T14:35:00Z",
  "version": "1.0.0"
}
```

**Rate Limit:** 100 requests/minute per IP

---

### GET /api/projects

List all registered projects.

**Request:**
```bash
curl http://localhost:5500/api/projects
```

**Response:**
```json
{
  "projects": [
    {
      "id": "factorio-blueprint-mcp",
      "name": "factorio-blueprint-mcp",
      "repo": "AidanC52/factorio-blueprint-mcp",
      "path": "C:\\Users\\coola\\OneDrive\\Documents\\Codex",
      "phase": "Phase 2b — ArrangementStrategy Engine",
      "status": "active"
    }
  ]
}
```

**Rate Limit:** 100 requests/minute per IP

---

### GET /api/agents

List defined agent roles and skills.

**Request:**
```bash
curl http://localhost:5500/api/agents
```

**Response:**
```json
{
  "agents": [
    {
      "role": "Backend Dev",
      "description": "Writes core ArrangementStrategy logic, database queries, API endpoints",
      "skills": ["TypeScript", "SQL", "Performance optimization"],
      "current_task": "Implement topology solver"
    },
    {
      "role": "DevOps",
      "description": "Manages CI/CD, deployment, infrastructure",
      "skills": ["GitHub Actions", "Vercel", "Docker"],
      "current_task": "Set up monitoring alerts"
    }
  ]
}
```

**Rate Limit:** 100 requests/minute per IP

---

### PUT /api/projects/:id

Update project metadata.

**Request:**
```bash
curl -X PUT http://localhost:5500/api/projects/factorio-blueprint-mcp \
  -H "Content-Type: application/json" \
  -d '{
    "phase": "Phase 2c — Power Grid Solver",
    "status": "active"
  }'
```

**Response:**
```json
{
  "success": true,
  "project": {
    "id": "factorio-blueprint-mcp",
    "phase": "Phase 2c — Power Grid Solver",
    "status": "active",
    "updatedAt": "2026-04-02T14:40:00Z"
  }
}
```

**Fields:**
- `phase` (string, optional) — Project phase or milestone
- `status` (string, optional) — "active", "paused", "archived"

**Rate Limit:** 10 requests/minute per IP (sensitive endpoint)

---

### Error Responses

All endpoints return errors in this format:

```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded: 100 requests per minute",
  "status": 429,
  "timestamp": "2026-04-02T14:45:00Z"
}
```

**Common Status Codes:**
- `200` OK — Request succeeded
- `400` Bad Request — Invalid input
- `404` Not Found — Resource not found
- `429` Too Many Requests — Rate limited
- `500` Internal Server Error — Server error

---

### OpenAPI/Swagger Documentation

For programmatic API documentation, the dashboard API follows REST conventions and can be documented with OpenAPI 3.1. A Swagger/OpenAPI spec can be generated from the API routes and served at `/api/docs` (future enhancement).

**Current API design:**
- RESTful endpoint structure
- JSON request/response bodies
- Standard HTTP methods (GET, POST, PUT, DELETE)
- Proper status codes and error handling

---

## Development

```bash
# Build TypeScript
npm run build

# Lint source
npm run lint

# Generate fresh data (live sources)
npm run generate

# Full validation
npm run build && npm run lint
```
