# 001: Single-File Frontend

**Date:** 2026-04-01
**Status:** active
**Context:** Dashboard needs a frontend. Options: React/Next.js, single-file HTML, or framework-based SPA.
**Decision:** Single-file HTML with embedded CSS and JS, served by Express.
**Rationale:** Matches the proven pattern from the Factorio dashboard. No build step for the frontend, instant reload, trivially deployable. The dashboard is a monitoring tool, not a web app — it doesn't need component architecture.
**Consequences:** If the dashboard grows significantly complex (50+ interactive components), we'd need to revisit. For 7 panels with data display and basic interactivity, single-file is sufficient.
