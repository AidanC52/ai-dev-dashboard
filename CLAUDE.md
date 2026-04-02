# AI Dev Team Dashboard

Real-time command center for monitoring AI agent development teams across multiple projects.

## Current Phase

**Phase 1** — Full build of all 7 dashboard panels with Express backend and Vercel deployment.
Next: Connect to live project data, multi-project registry.

## Hard Rules

- Never hardcode API keys or tokens in source files — use environment variables
- Never commit .env files
- All data fetching happens server-side — the frontend receives pre-processed JSON
- Dashboard must work with zero projects registered (empty state)
- All panels must be responsive (desktop + tablet)

## Context Loading (Three-Layer Architecture)

The dashboard uses a three-layer context system powered by `.brain/` directory:
- Architecture decisions: `.brain/decisions/`
- Agent roles: `.brain/agents/`
- System design: `.brain/architecture/`
- Security policy: `.brain/security/`
- Current state: `.brain/state/`

Token budgeting across context layers ensures orchestrator can manage 7 pillars across multiple projects while maintaining decision provenance and cost visibility.

## Model Routing

| Task | Model | Reason |
|------|-------|--------|
| Architecture, data pipeline design | Opus | Judgment |
| UI implementation, API routes | Sonnet | Execution |
| Docs, config, boilerplate | Haiku | Speed |
| Code review | Opus | Catches subtleties |

## Communication

- Lead with action, keep commentary short.
- Architectural decisions require PM confirmation before implementation.

## Validation

```
npm run build && npm run lint && npm run test
```
