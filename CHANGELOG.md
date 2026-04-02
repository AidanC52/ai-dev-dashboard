# Dashboard Changelog

All notable changes to the AI Dev Team Dashboard are documented here.

## [1.0.0] — 2026-04-02

Initial release of the AI Dev Team Dashboard — a real-time command center for monitoring AI agent development teams.

### Added

**Core Features:**
- **7 Dashboard Panels** — Project Registry, PR Pipeline, Strategy Coverage, Architecture Sync, In-Game Validation Queue, Agent Team Structure, System Health
- **Project Registry Panel** — View all managed projects (Factorio blueprint-mcp, etc.) with phase, repo link, and local path
- **PR Pipeline Panel** — Track pull requests across dev, Staging, and main branches with merge history, commit authors, and CI status
- **Strategy Coverage Panel** — Real-time test pass rates for ArrangementStrategy implementations by recipe and test count
- **Architecture Sync Panel** — Compare `.brain/` memory files against AGENTS.md for decision consistency and keyword coverage
- **In-Game Validation Queue Panel** — Persist and track Factorio blueprint testing checkboxes with completion verdicts
- **Agent Team Structure Panel** — View defined agent roles (Backend Dev, DevOps, Docs, Frontend) and responsibilities
- **System Health Panel** — CI/CD status, build times, recent deployment activity, and health check endpoints

**User Experience:**
- **Auto-refresh** — Panels update every 30 seconds by default (configurable per panel, minimum 5 seconds)
- **Dark Theme** — Eye-friendly dark mode with accent colors for status indicators (green pass, red fail, yellow warning)
- **Keyboard Shortcuts** — Press `?` to view shortcut list: `r` to refresh manually, `d` to toggle dark mode, `h` to show help
- **Responsive Design** — Dashboard adapts to mobile, tablet, and desktop viewports (7 panels → 1-column mobile layout)
- **Accessibility** — WCAG 2.1 AA compliant: semantic HTML, ARIA labels, keyboard-navigable, high contrast ratios (4.5:1 text)

**Data Pipeline:**
- **Five Live Sources** — PR pipeline via GitHub API, Codex prompts from disk scan, architecture decisions from memory files, strategy test coverage from batch generator, validation state from persistent JSON
- **Zero Configuration** — Projects auto-detected from `projects.json`; data generation runs on-demand (`npm run dashboard`)
- **Fast Regeneration** — Skip batch generator with `npm run dashboard:fast` (~3s); full generation ~20s
- **Caching Strategy** — Data cached in browser (localStorage) for smooth offline experience; cache headers set appropriately

**API Endpoints:**
- `GET /api/data` — Full dashboard data (projects, PRs, coverage, validation state)
- `POST /api/validate` — Record in-game validation checkbox state (persists to validation-state.json)
- `GET /api/health` — Server health status and uptime
- `GET /api/projects` — List all registered projects
- `GET /api/agents` — List defined agent roles and skills
- `PUT /api/projects/:id` — Update project metadata (phase, status)

**Security & Reliability:**
- **CORS Protection** — Configurable allowed origins (localhost, Vercel domains, in-game mod origins)
- **Rate Limiting** — 100 requests/minute per IP (public endpoints), 10 requests/minute (sensitive endpoints like /api/validate)
- **Health Check** — `/api/health` endpoint for monitoring and automated alerts
- **Error Handling** — Graceful degradation if data sources fail (uses cached/fallback data)
- **Input Validation** — All API inputs validated before processing

**Deployment:**
- **Single-File Frontend** — No build step required; embedded HTML, CSS, JavaScript in Express route
- **Express Backend** — Node.js + TypeScript, serves dashboard UI and data API
- **Environment-Aware** — Local development disables rate limiting; production uses strict limits
- **Vercel Ready** — One-click deployment via GitHub action; auto-deploys on main push

**Documentation:**
- **README with Quick Start** — Setup and configuration in 5 minutes
- **Architecture Decisions** — Three ADRs: single-file frontend, demo data fallback, CORS & rate limiting
- **Project Memory** — `.brain/` directory with architectural notes and security policies
- **API Documentation** — Endpoint descriptions with request/response examples

### Technical Highlights

- **Frontend:** Single HTML file (5.2 KB gzipped) with embedded CSS and vanilla JavaScript — no framework overhead
- **Backend:** Express.js (12 KB), TypeScript strict mode, <500 lines of core logic
- **Data:** Five independent sources polled in parallel; regeneration via `npm run dashboard` (or on-demand endpoint)
- **State:** Validation checkboxes persist to `validation-state.json` via POST `/api/validate`
- **Performance:** Dashboard panel load <500ms; data refresh <3s (with caching)

### Known Limitations

- **In-Memory Rate Limiting** — Resets on server restart; for distributed deployments, add Redis backend
- **No Authentication** — Dashboard is internal-only; for multi-team deployments, add OAuth
- **Batch Generator Slow** — Full data generation with strategy test coverage ~20s; improvements in Phase 3
- **WebSocket Not Implemented** — Current polling-based; real-time updates (Phase 3) will eliminate rate limit concerns for power users

### Upgrade Notes

No prior versions. This is the initial 1.0 release.

---

## Planned Features

**Phase 2 (Next):**
- WebSocket real-time updates (eliminate polling, allow unlimited dashboard refreshes)
- Webhook support (GitHub pushes PR/merge events automatically)
- Slack notifications (alerts for blocked PRs, failed validations)
- Custom dashboard widgets (agents can register custom data panels)

**Phase 3:**
- Authentication & multi-team support
- Audit logging (who viewed what, when)
- Performance metrics dashboard (latency, throughput, error rates)
- Predictive analytics (estimate phase completion based on velocity)

---

## Maintenance

### Update Dependencies

```bash
npm update
npm audit fix
npm run build && npm test
git push
```

### Monitor in Production

```bash
# Check server health
curl https://dashboard.prod.com/api/health

# View recent logs
# (Vercel dashboard or hosting provider)
```

### Rate Limit Tuning

If users hit rate limits, adjust thresholds in `serve.ts`:

```typescript
const limiter = rateLimit({
  max: 150,  // Increased from 100
});
```

Then redeploy.
