# 002: Demo Data Fallback

**Date:** 2026-04-01
**Status:** active

## Context

The dashboard needs to work on first run before any data generation has occurred. Without fallback data, users see a blank screen and have no idea what the dashboard does or how to populate it.

## Decision

When `dashboard-data.json` doesn't exist, the data API returns demo data showing:
- 2 sample projects (factorio-blueprint-mcp, ai-dev-dashboard)
- 3 sample PRs in various pipeline stages
- Strategy coverage with mixed PASS/WARN/FAIL results
- Architecture sync indicators
- Empty validation queue

## Rationale

Demo data provides immediate visual feedback and teaches users what each panel shows. It accelerates onboarding — users can see a fully populated dashboard before registering their first project.

## Consequences

Users must be aware that demo data is not real project data. If this distinction isn't clear, users might try to interact with demo PRs or think the data persists. We mitigate this by:
- Adding a banner at the top of the dashboard when running in demo mode
- Showing demo data only until the first `npm run generate` call
- Documenting the behavior in README.md

## Implementation

Server checks for `dashboard-data.json` existence:
- If exists: return JSON
- If missing: return hardcoded demo object with same schema as real data
