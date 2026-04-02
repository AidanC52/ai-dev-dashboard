# Secrets Policy

## Environment Variables

- `GITHUB_TOKEN` — used server-side only for GitHub API calls
- `PORT` — server port, no security concern
- `PROJECTS_CONFIG` — path to projects registry, no security concern

## Rules

- GITHUB_TOKEN is never sent to the frontend
- API responses are pre-processed — raw GitHub API data is filtered before serving
- No authentication on the dashboard itself (it's a local/internal tool)
- If deploying to Vercel publicly, add authentication before exposing
