# 003: Rate Limiting and CORS

**Date:** 2026-04-02
**Status:** accepted
**Decision maker:** Aidan (Project Lead)

## Context

The dashboard API is exposed to the internet and accessible from in-game mod GUIs, external monitoring tools, and potential third-party integrations. Without CORS and rate limiting, the API is vulnerable to:

1. **CORS issues** — In-game mods and external dashboards can't make API requests due to same-origin policy
2. **Brute-force attacks** — Attackers can spam `/api/data` without cost, extracting sensitive project metadata
3. **DoS attacks** — A single client can exhaust server resources with unlimited requests
4. **Accidental abuse** — Poorly-written monitoring tools could spam the API with polling

## Decision

Implement two layers of protection:

1. **CORS (Cross-Origin Resource Sharing)** — Allow requests from trusted origins (in-game mod, web dashboard, monitoring tools)
2. **Rate limiting** — 100 requests/minute per IP, 10 requests/minute for sensitive endpoints (/api/validate, /api/projects/:id)

## Rationale

**CORS first, default-deny:** The dashboard server runs at `http://localhost:5500` (development) or a Vercel domain (production). In-game mods will hit the server from different origins. CORS headers must be present, but we whitelist specific origins to prevent framing/redirect attacks.

**Rate limiting graduated by endpoint:**
- Public endpoints (`/api/data`, `/api/health`) — 100/min (comfortable for polling dashboards)
- Sensitive endpoints (`/api/validate`, `/api/projects/:id`) — 10/min (prevents enumeration attacks)
- No rate limit on read-only non-sensitive endpoints to keep dashboard snappy

**Implementation:** Use `express-rate-limit` (150B minified) and native CORS headers. Custom middleware so agents can easily adjust thresholds or disable limits for local testing.

## Consequences

**Positive:**
- In-game mods can reliably make cross-origin requests
- Accidental API spam (broken monitoring) is caught early
- Intentional attacks on sensitive endpoints are throttled
- Monitoring tools can update at reasonable intervals without concern

**Negative:**
- External dashboards refreshing every 5 seconds (12 req/min) stay under 100/min budget, but a dashboard refreshing every 1 second (60 req/min) per session will hit limits with 2+ concurrent users
  - *Mitigation:* Minimum refresh interval is 5 seconds; local development disables rate limiting
- API clients need to handle 429 (Too Many Requests) responses with exponential backoff
- Rate limit state is in-memory (resets on server restart); for distributed deployments, use Redis backend

**Tradeoff:** Dashboard refresh minimum is 5 seconds. For real-time monitoring, use WebSocket (planned for Phase 3).

## Implementation Details

### CORS Configuration

```javascript
app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = [
      'http://localhost:3000',     // Local dev
      'http://localhost:5500',     // Dashboard
      /\.vercel\.app$/,            // Production Vercel
      /\.factorio-mod-gui$/,       // In-game mod origin
    ];
    const isAllowed = allowedOrigins.some(allowed => {
      if (allowed instanceof RegExp) return allowed.test(origin);
      return allowed === origin;
    });
    callback(null, isAllowed ? origin : false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  maxAge: 86400,  // Preflight cache 24h
}));
```

### Rate Limiting Configuration

```javascript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 60 * 1000,     // 1 minute window
  max: 100,                // 100 requests per window
  keyGenerator: (req) => req.ip,
  skip: (req) => process.env.NODE_ENV === 'development',  // Disabled locally
});

const sensitiveEndpointLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,                 // Only 10/minute for sensitive ops
  keyGenerator: (req) => req.ip,
  skip: (req) => process.env.NODE_ENV === 'development',
});

app.use('/api/', limiter);  // 100/min for most endpoints
app.post('/api/validate', sensitiveEndpointLimiter, validateHandler);  // 10/min
```

### Client Handling

Clients should implement exponential backoff:

```javascript
async function fetchWithRetry(url, maxRetries = 3) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const response = await fetch(url);
    if (response.status !== 429) return response;  // Success

    // Rate limited: wait and retry
    const delay = Math.pow(2, attempt) * 1000;  // 1s, 2s, 4s
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  throw new Error('Rate limited');
}
```

## Future Improvements

- **Redis backend** — For load-balanced deployments (multiple server instances)
- **Per-user rate limits** — If dashboard adds authentication, limit by user ID instead of IP
- **WebSocket** — Real-time updates avoid polling, zero rate limit concerns
- **Adaptive rate limiting** — Increase limits during high-load periods, decrease during DoS detection
