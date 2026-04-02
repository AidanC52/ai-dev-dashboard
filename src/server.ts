import express, { Request, Response, NextFunction } from 'express';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');

const app = express();
const PORT = parseInt(process.env.PORT || '5500', 10);

// Paths
const PUBLIC_DIR = join(ROOT, 'public');
const DATA_FILE = join(ROOT, 'dashboard-data.json');
const VALIDATION_FILE = join(ROOT, 'validation-state.json');
const PROJECTS_FILE = process.env.PROJECTS_CONFIG || join(ROOT, 'projects.json');

// ============================================
// RATE LIMITING MIDDLEWARE
// ============================================
// Basic rate-limit throttling by IP address to prevent abuse
const requestCounts = new Map<string, number[]>();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 100; // max 100 requests per minute per IP

function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || 'unknown';
  const now = Date.now();

  if (!requestCounts.has(ip)) {
    requestCounts.set(ip, []);
  }

  const timestamps = requestCounts.get(ip) ?? [];
  // Remove old timestamps outside the window
  const activeTimestamps = timestamps.filter(t => now - t < RATE_LIMIT_WINDOW);

  if (activeTimestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    res.status(429).json({ error: 'Rate limit exceeded' });
    return;
  }

  activeTimestamps.push(now);
  requestCounts.set(ip, activeTimestamps);
  next();
}

// ============================================
// CORS MIDDLEWARE
// ============================================
// Enable Cross-Origin Resource Sharing for dashboard API endpoints
function corsMiddleware(req: Request, res: Response, next: NextFunction) {
  // Allow requests from same origin and localhost variants
  const origin = req.headers.origin || '';
  const allowedOrigins = [
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://technologyinsales.com',
    'https://www.technologyinsales.com'
  ];

  if (allowedOrigins.includes(origin) || !origin) {
    res.header('Access-Control-Allow-Origin', origin || '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.header('Access-Control-Allow-Credentials', 'true');
  }

  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }

  next();
}

// ============================================
// REQUEST LOGGING MIDDLEWARE
// ============================================
// Log all incoming requests with method, path, status, and duration
function requestLoggingMiddleware(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();
  const originalSend = res.send.bind(res);

  res.send = function(data: unknown) {
    const duration = Date.now() - startTime;
    const method = req.method;
    const path = req.path;
    const statusCode = res.statusCode;
    console.log(`[${new Date().toISOString()}] ${method} ${path} → ${statusCode} (${duration}ms)`);
    return originalSend.call(this, data);
  };

  next();
}

// Middleware
app.use(corsMiddleware);
app.use(rateLimitMiddleware);
app.use(requestLoggingMiddleware);
app.use(express.json());
app.use(express.static(PUBLIC_DIR));

// ============================================
// API Routes
// ============================================

// Serve dashboard data
app.get('/api/data', (_req, res) => {
  try {
    if (!existsSync(DATA_FILE)) {
      // Return demo data if no generated data exists yet
      res.json(getDemoData());
      return;
    }
    const raw = readFileSync(DATA_FILE, 'utf-8');
    const data = JSON.parse(raw);

    // Merge validation state
    if (existsSync(VALIDATION_FILE)) {
      data.validationState = JSON.parse(readFileSync(VALIDATION_FILE, 'utf-8'));
    }

    res.json(data);
  } catch (err) {
    console.error('Error reading data:', err);
    res.status(500).json({ error: 'Failed to read dashboard data' });
  }
});

// Persist validation state
app.post('/api/validate', (req, res) => {
  try {
    writeFileSync(VALIDATION_FILE, JSON.stringify(req.body, null, 2));
    res.json({ ok: true });
  } catch (err) {
    console.error('Error saving validation:', err);
    res.status(500).json({ error: 'Failed to save validation state' });
  }
});

// Health check (for Vercel / uptime monitoring)
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Projects registry
app.get('/api/projects', (_req, res) => {
  try {
    if (!existsSync(PROJECTS_FILE)) {
      res.json([]);
      return;
    }
    const projects = JSON.parse(readFileSync(PROJECTS_FILE, 'utf-8'));
    res.json(projects);
  } catch (err) {
    console.error('Error reading projects:', err);
    res.json([]);
  }
});

// Agents status endpoint
app.get('/api/agents', (_req, res) => {
  try {
    const data = existsSync(DATA_FILE) ? JSON.parse(readFileSync(DATA_FILE, 'utf-8')) : getDemoData();
    res.json(data.agents || []);
  } catch (err) {
    console.error('Error reading agents:', err);
    res.status(500).json({ error: 'Failed to read agents data' });
  }
});

// Update project configuration
app.put('/api/projects/:id', (req, res) => {
  try {
    if (!existsSync(PROJECTS_FILE)) {
      res.status(404).json({ error: 'Projects file not found' });
      return;
    }
    const projects = JSON.parse(readFileSync(PROJECTS_FILE, 'utf-8'));
    const index = projects.findIndex((p: Record<string, unknown>) => p.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    projects[index] = { ...projects[index], ...req.body };
    writeFileSync(PROJECTS_FILE, JSON.stringify(projects, null, 2));
    res.json({ ok: true, project: projects[index] });
  } catch (err) {
    console.error('Error updating project:', err);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// ============================================
// Demo Data (for first-run experience)
// ============================================

function getDemoData() {
  return {
    agents: [
      { role: 'orchestrator', status: 'active', task: 'Decomposing feature request into agent tasks', lastActive: '2m ago' },
      { role: 'backend-dev', status: 'active', task: 'Implementing auth endpoints on feature/auth-api', lastActive: '5m ago' },
      { role: 'frontend-dev', status: 'idle', task: '', lastActive: '1h ago' },
      { role: 'devops', status: 'active', task: 'Configuring CI pipeline for new project', lastActive: '3m ago' },
      { role: 'reviewer', status: 'idle', task: '', lastActive: '30m ago' },
      { role: 'docs-agent', status: 'idle', task: '', lastActive: '2h ago' },
    ],
    prs: [
      { number: 42, title: 'feat(auth): add JWT refresh endpoint', stage: 'review', branch: 'feature/auth-refresh' },
      { number: 41, title: 'feat(api): user profile CRUD', stage: 'staging', branch: 'feature/user-profile' },
      { number: 40, title: 'chore(ci): add GitHub Actions workflow', stage: 'shipped', branch: 'chore/ci-setup' },
      { number: 39, title: 'feat(core): database schema v1', stage: 'shipped', branch: 'feature/db-schema' },
      { number: 43, title: 'fix(auth): handle expired tokens gracefully', stage: 'dev', branch: 'fix/token-expiry' },
    ],
    branches: {
      active: 4,
      stale: 2,
      unprotected: 0,
      staleBranchNames: ['feature/old-experiment', 'codex/draft-readme']
    },
    ci: {
      status: 'pass',
      testCount: 47,
      runs: [
        { name: 'Build', status: 'pass' },
        { name: 'Lint', status: 'pass' },
        { name: 'Test', status: 'pass' },
        { name: 'Secret Scan', status: 'pass' },
      ]
    },
    security: {
      secretScan: 'pass',
      depAudit: 'pass',
      branchProt: 'pass',
      hooks: 'warn'
    },
    validation: [
      {
        id: 'pr-42',
        title: 'PR #42 — JWT Refresh Endpoint',
        checks: ['Tokens refresh correctly', 'Expired tokens rejected', 'Refresh token rotation works'],
        resolved: false
      },
      {
        id: 'pr-41',
        title: 'PR #41 — User Profile CRUD',
        checks: ['Create profile', 'Read profile', 'Update profile', 'Delete profile'],
        resolved: false
      }
    ],
    projects: [
      { name: 'factorio-blueprint-mcp', repo: 'AidanC52/factorio-blueprint-mcp', phase: 'Phase 2b', ciStatus: 'pass', openPRs: 2, branches: 17 },
      { name: 'ai-dev-dashboard', repo: 'AidanC52/ai-dev-dashboard', phase: 'Phase 1', ciStatus: 'pass', openPRs: 0, branches: 1 },
    ]
  };
}

// ============================================
// GLOBAL ERROR HANDLER
// ============================================
// Catch unhandled exceptions and unhandled promise rejections
process.on('uncaughtException', (err) => {
  console.error(`[FATAL] Uncaught Exception: ${err.message}`);
  console.error(err.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error(`[FATAL] Unhandled Rejection at:`, promise, `reason:`, reason);
  process.exit(1);
});

// ============================================
// GRACEFUL SHUTDOWN HANDLER
// ============================================
// Handle SIGTERM and SIGINT to shut down gracefully
function gracefulShutdown(signal: string) {
  console.log(`\n[${signal}] Received shutdown signal. Closing gracefully...`);
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });

  // Force exit after 10 seconds
  setTimeout(() => {
    console.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ============================================
// START
// ============================================

const server = app.listen(PORT, () => {
  console.log(`\n  AI Dev Team — Command Center`);
  console.log(`  http://localhost:${PORT}\n`);
});
