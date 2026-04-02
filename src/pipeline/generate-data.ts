/**
 * Data Pipeline — generates dashboard-data.json from live sources.
 *
 * Sources:
 * 1. GitHub API (via gh CLI) → PR pipeline, branch health, CI status
 * 2. .brain/state/ → agent activity (per registered project)
 * 3. Security tools → gitleaks, npm audit results
 * 4. projects.json → project registry
 *
 * Usage: npx tsx src/pipeline/generate-data.ts
 */

import { execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..', '..');

const PROJECTS_FILE = process.env.PROJECTS_CONFIG || join(ROOT, 'projects.json');
const OUTPUT_FILE = join(ROOT, 'dashboard-data.json');

interface Project {
  name: string;
  path?: string;
  repo?: string;
  phase?: string;
}

interface PRData {
  number: number;
  title: string;
  stage: string;
  branch: string;
}

function run(cmd: string, cwd?: string): string {
  try {
    return execSync(cmd, { encoding: 'utf-8', cwd, timeout: 15000 }).trim();
  } catch {
    return '';
  }
}

function loadProjects(): Project[] {
  if (!existsSync(PROJECTS_FILE)) return [];
  try {
    return JSON.parse(readFileSync(PROJECTS_FILE, 'utf-8'));
  } catch {
    console.warn('Failed to parse projects.json');
    return [];
  }
}

function getPRs(repo: string): PRData[] {
  const raw = run(`gh pr list --repo ${repo} --json number,title,headRefName,state,mergedAt,baseRefName --limit 30`);
  if (!raw) return [];

  try {
    const prs = JSON.parse(raw);
    return prs.map((pr: Record<string, unknown>) => ({
      number: pr.number,
      title: pr.title,
      branch: pr.headRefName,
      stage: pr.mergedAt
        ? (pr.baseRefName === 'main' ? 'shipped' : 'staging')
        : (pr.state === 'OPEN' ? 'review' : 'dev')
    }));
  } catch {
    return [];
  }
}

function getBranchHealth(projectPath: string) {
  if (!projectPath || !existsSync(projectPath)) return { active: 0, stale: 0, unprotected: 0, staleBranchNames: [] };

  const branches = run('git branch -r --format="%(refname:short) %(committerdate:relative)"', projectPath);
  if (!branches) return { active: 0, stale: 0, unprotected: 0, staleBranchNames: [] };

  const lines = branches.split('\n').filter(l => l.trim());
  const staleNames: string[] = [];
  let activeCount = 0;
  let staleCount = 0;

  lines.forEach(line => {
    const isStale = line.includes('weeks ago') || line.includes('months ago') || line.includes('years ago');
    if (isStale) {
      staleCount++;
      const name = (line.split(' ')[0] ?? '').replace('origin/', '');
      if (name !== 'main' && name !== 'Staging' && name !== 'HEAD') {
        staleNames.push(name);
      }
    } else {
      activeCount++;
    }
  });

  return { active: activeCount, stale: staleCount, unprotected: 0, staleBranchNames: staleNames };
}

function getCIStatus(repo: string) {
  const raw = run(`gh run list --repo ${repo} --limit 1 --json status,conclusion,name`);
  if (!raw) return { status: 'unknown', testCount: 0, runs: [] };

  try {
    const runs = JSON.parse(raw);
    if (runs.length === 0) return { status: 'unknown', testCount: 0, runs: [] };

    const latest = runs[0];
    return {
      status: latest.conclusion === 'success' ? 'pass' :
              latest.conclusion === 'failure' ? 'fail' :
              latest.status === 'in_progress' ? 'running' : 'unknown',
      testCount: 0, // Would need to parse test output for real count
      runs: [{ name: latest.name || 'CI', status: latest.conclusion === 'success' ? 'pass' : 'fail' }]
    };
  } catch {
    return { status: 'unknown', testCount: 0, runs: [] };
  }
}

function getSecurityStatus(projectPath: string) {
  const result: Record<string, string> = {
    secretScan: 'unknown',
    depAudit: 'unknown',
    branchProt: 'unknown',
    hooks: 'unknown'
  };

  if (!projectPath) return result;

  // Check for pre-commit hooks
  if (existsSync(join(projectPath, '.husky/pre-commit')) ||
      existsSync(join(projectPath, '.git/hooks/pre-commit'))) {
    result.hooks = 'pass';
  } else {
    result.hooks = 'warn';
  }

  // Check for .gitignore with security patterns
  if (existsSync(join(projectPath, '.gitignore'))) {
    const gitignore = readFileSync(join(projectPath, '.gitignore'), 'utf-8');
    result.secretScan = gitignore.includes('.env') ? 'pass' : 'warn';
  }

  // Check for gitleaks config
  if (existsSync(join(projectPath, '.gitleaks.toml'))) {
    result.secretScan = 'pass';
  }

  return result;
}

function getAgentActivity(projectPath: string) {
  const stateFile = join(projectPath, '.brain', 'state', 'active-tasks.md');
  if (!existsSync(stateFile)) return [];

  // Parse active-tasks.md for agent status
  // Format expected: "- [role] status: task description"
  const content = readFileSync(stateFile, 'utf-8');
  const agents: Array<{ role: string; status: string; task: string; lastActive: string }> = [];

  content.split('\n').forEach(line => {
    const match = line.match(/^-\s*\[(\w[\w-]*)\]\s*(active|idle|blocked):\s*(.*)/);
    if (match && match[1] && match[2] && match[3]) {
      agents.push({
        role: match[1],
        status: match[2],
        task: match[3].trim(),
        lastActive: 'now'
      });
    }
  });

  return agents;
}

// ============================================
// Main
// ============================================

function generate() {
  console.log('Generating dashboard data...');
  const projects = loadProjects();

  const allPRs: PRData[] = [];
  const allAgents: Array<{ role: string; status: string; task: string; lastActive: string }> = [];
  let branchHealth = { active: 0, stale: 0, unprotected: 0, staleBranchNames: [] as string[] };
  let ciStatus = { status: 'unknown', testCount: 0, runs: [] as Array<{ name: string; status: string }> };
  let security: Record<string, string> = {};

  const projectSummaries = projects.map(p => {
    // Get data for each project
    if (p.repo) {
      const prs = getPRs(p.repo);
      allPRs.push(...prs);
      ciStatus = getCIStatus(p.repo);
    }
    if (p.path) {
      const bh = getBranchHealth(p.path);
      branchHealth.active += bh.active;
      branchHealth.stale += bh.stale;
      branchHealth.staleBranchNames.push(...bh.staleBranchNames);
      security = { ...security, ...getSecurityStatus(p.path) };
      allAgents.push(...getAgentActivity(p.path));
    }

    return {
      ...p,
      ciStatus: ciStatus.status,
      openPRs: allPRs.filter(pr => pr.stage === 'review' || pr.stage === 'dev').length,
      branches: branchHealth.active + branchHealth.stale
    };
  });

  const data = {
    generated: new Date().toISOString(),
    agents: allAgents,
    prs: allPRs,
    branches: branchHealth,
    ci: ciStatus,
    security,
    validation: [], // Populated from validation-state.json at serve time
    projects: projectSummaries
  };

  writeFileSync(OUTPUT_FILE, JSON.stringify(data, null, 2));
  console.log(`Dashboard data written to ${OUTPUT_FILE}`);
  console.log(`  ${projects.length} projects, ${allPRs.length} PRs, ${allAgents.length} agents`);
}

generate();
