# AGENTS.md — ai-dev-dashboard

## Setup

```bash
git fetch origin
git checkout Staging
git pull
git checkout -b feature/<feature-name>
```

## Branch Strategy

- `main`: stable only. Never commit directly.
- `Staging`: integration branch. PRs from feature branches merge here.
- `feature/<topic>`: feature branches, created from Staging.
- Promotion: Staging → main via PR only, after validation.

All commits use conventional commit format (see PR Format below).

## PR Format

Title: `<type>(<area>): <short outcome>`
Types: feat, fix, refactor, docs, test, chore, perf

## Validation

Run before every PR:
```
npm run build && npm run lint
```

## Your Role

Read `.brain/agents/{your-role}.md` before starting work.

## Hard Rules

- Never push directly to main
- Never commit files matching: .env, .env.*, credentials.*, *secret*, *.pem, *.key
- Never install dependencies without including them in the lock file
- Run validation before opening any PR
- If unsure about a decision, stop and ask the orchestrator

## Communication

- Commit messages: conventional commits (`feat:`, `fix:`, `docs:`, etc.)
- PR descriptions: what changed, why, how to test
