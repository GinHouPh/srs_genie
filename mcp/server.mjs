#!/usr/bin/env node

/**
 * SRS Genie Model Context Protocol (MCP) Server (v2.0.0)
 * Implements MCP JSON-RPC 2.0 specification over STDIO (protocolVersion 2024-11-05).
 * Aligned with system2specs v2.0.0 (61-file spec suite, git-derived task states,
 * completion evidence, change requests, and strategic planning documents).
 * Hardened with SHA-256 token verification, symlink-aware path traversal defenses,
 * deterministic project root resolution, and sliding-window rate limiting.
 */

import fs from 'fs';
import path from 'path';
import readline from 'readline';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..');

/**
 * Parse CLI flags supporting both `--flag=value` and `--flag value`.
 */
function parseCliArgs(argv) {
  const parsed = { key: null, root: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--key=')) {
      parsed.key = arg.slice(6);
    } else if (arg === '--key' && i + 1 < argv.length) {
      parsed.key = argv[++i];
    } else if (arg.startsWith('--root=')) {
      parsed.root = arg.slice(7);
    } else if (arg === '--root' && i + 1 < argv.length) {
      parsed.root = argv[++i];
    }
  }
  return parsed;
}

const cliArgs = parseCliArgs(process.argv.slice(2));
const ROOT_DIR = path.resolve(cliArgs.root || process.env.SRS_PROJECT_ROOT || DEFAULT_ROOT_DIR);
const SPECS_DIR = path.join(ROOT_DIR, '.specs');
const STRATEGIC_PLANS_DIR = path.join(ROOT_DIR, 'strategic_plans');

// Expected server key (enforced when SRS_MCP_KEY is configured on the host)
const REQUIRED_KEY = process.env.SRS_MCP_KEY || null;

// Rate limiting state: sliding window (120 reqs/min)
const RATE_LIMIT_WINDOW_MS = 60000;
const RATE_LIMIT_MAX = 120;
let requestTimestamps = [];

function checkRateLimit() {
  const now = Date.now();
  requestTimestamps = requestTimestamps.filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  if (requestTimestamps.length >= RATE_LIMIT_MAX) {
    return false;
  }
  requestTimestamps.push(now);
  return true;
}

/**
 * Constant-time key comparison using SHA-256.
 * Accepts credentials from RPC params, CLI `--key`, or `SRS_GENIE_API_KEY` env var.
 */
function verifyApiKey(presentedKey) {
  if (!REQUIRED_KEY) return true;
  if (!presentedKey || typeof presentedKey !== 'string') return false;

  try {
    const hashExpected = crypto.createHash('sha256').update(REQUIRED_KEY).digest();
    const hashPresented = crypto.createHash('sha256').update(presentedKey).digest();
    return crypto.timingSafeEqual(hashExpected, hashPresented);
  } catch {
    return false;
  }
}

function getPresentedApiKey(request, params) {
  return (
    params?.apiKey ||
    request?.apiKey ||
    params?.arguments?.apiKey ||
    cliArgs.key ||
    process.env.SRS_GENIE_API_KEY ||
    null
  );
}

/**
 * Strict lexical + symlink-aware path traversal defense.
 */
function resolveSafeFile(baseDir, targetRelPath) {
  if (!targetRelPath || typeof targetRelPath !== 'string') {
    return { safe: false, reason: 'Access denied: Illegal path traversal detected' };
  }
  if (targetRelPath.includes('\0')) {
    return { safe: false, reason: 'Access denied: Illegal path traversal detected' };
  }

  const normalizedRel = targetRelPath.replace(/\\/g, '/').trim();
  if (!normalizedRel || path.isAbsolute(normalizedRel)) {
    return { safe: false, reason: 'Access denied: Illegal path traversal detected' };
  }

  const lexicalTarget = path.resolve(baseDir, normalizedRel);
  const lexicalRel = path.relative(baseDir, lexicalTarget);
  if (lexicalRel.startsWith('..') || path.isAbsolute(lexicalRel) || lexicalRel === '') {
    return { safe: false, reason: 'Access denied: Illegal path traversal detected' };
  }

  if (!fs.existsSync(lexicalTarget)) {
    return { safe: true, exists: false, resolvedPath: lexicalTarget };
  }

  let stat;
  try {
    stat = fs.statSync(lexicalTarget);
  } catch {
    return { safe: true, exists: false, resolvedPath: lexicalTarget };
  }

  if (!stat.isFile()) {
    return { safe: false, reason: `Path is a directory, not a file: ${targetRelPath}` };
  }

  try {
    const realBase = fs.realpathSync(baseDir);
    const realTarget = fs.realpathSync(lexicalTarget);
    const realRel = path.relative(realBase, realTarget);
    if (realRel.startsWith('..') || path.isAbsolute(realRel)) {
      return { safe: false, reason: 'Access denied: Symlink target outside allowed directory' };
    }
    return { safe: true, exists: true, resolvedPath: realTarget };
  } catch {
    return { safe: false, reason: 'Access denied: Unable to resolve target path' };
  }
}

/**
 * Recursively collects relative `.md` file paths inside `baseDir`, ignoring symlinks escaping `baseDir`.
 */
function collectMarkdownFiles(baseDir, currentDir = baseDir, results = []) {
  if (!fs.existsSync(currentDir)) return results;
  let realBase;
  try {
    realBase = fs.realpathSync(baseDir);
  } catch {
    return results;
  }

  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    let realPath;
    try {
      realPath = fs.realpathSync(fullPath);
    } catch {
      continue;
    }
    const relFromBase = path.relative(realBase, realPath);
    if (relFromBase.startsWith('..') || path.isAbsolute(relFromBase)) {
      continue;
    }

    let stat;
    try {
      stat = fs.statSync(realPath);
    } catch {
      continue;
    }

    if (stat.isDirectory()) {
      collectMarkdownFiles(baseDir, realPath, results);
    } else if (stat.isFile() && entry.name.endsWith('.md')) {
      results.push(relFromBase.replace(/\\/g, '/'));
    }
  }
  return results.sort();
}

/**
 * Reads active `claim/TASK-NNN` git refs if the project root is a git repository.
 */
function getGitClaimedTaskIds() {
  const claimed = new Set();
  try {
    const output = execFileSync(
      'git',
      ['for-each-ref', '--format=%(refname:short)', 'refs/heads/claim/', 'refs/remotes/origin/claim/'],
      { cwd: ROOT_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    );
    for (const line of output.split(/\r?\n/)) {
      const match = line.match(/claim\/(TASK-\d+)/i);
      if (match) claimed.add(match[1].toUpperCase());
    }
  } catch {
    // Not a git repo or git unavailable; ignore gracefully
  }
  return claimed;
}

/**
 * Parses `.specs/execution/tasks.md` and resolves live status per system2specs v2.0.0:
 * - `done`: `.specs/state/completed/TASK-NNN.md` exists
 * - `claimed`: git ref `claim/TASK-NNN` / `origin/claim/TASK-NNN` exists (or legacy Status)
 * - `blocked`: any `Depends on` task is not `done`
 * - `todo`: unblocked and unclaimed
 */
function parseSpecTasks(content) {
  const strippedFences = content.replace(/```[\s\S]*?```/g, '');
  const parts = strippedFences.split(/(?=^###\s+TASK-\d+)/gm);
  const completedDir = path.join(SPECS_DIR, 'state', 'completed');
  const gitClaims = getGitClaimedTaskIds();

  const tasks = [];
  for (const part of parts) {
    const headerMatch = part.match(/^###\s+(TASK-\d+)\s*:\s*(.+)$/m);
    if (!headerMatch) continue;

    const id = headerMatch[1].toUpperCase();
    const title = headerMatch[2].trim();

    const depsMatch = part.match(/^\s*(?:-\s*)?\*\*Depends on:\*\*\s*(.+)$/im);
    const dependsOn = [];
    if (depsMatch) {
      const found = depsMatch[1].match(/TASK-\d+/gi);
      if (found) {
        for (const d of found) dependsOn.push(d.toUpperCase());
      }
    }

    const legacyStatusMatch = part.match(/^\s*(?:-\s*)?\*\*Status:\*\*\s*([a-zA-Z0-9_-]+)/im);
    const legacyStatus = legacyStatusMatch ? legacyStatusMatch[1].toLowerCase() : null;

    const hasEvidence = fs.existsSync(path.join(completedDir, `${id}.md`));
    const isClaimed = gitClaims.has(id);

    tasks.push({
      id,
      title,
      dependsOn,
      legacyStatus,
      hasEvidence,
      isClaimed,
      raw: part.trim()
    });
  }

  const doneSet = new Set(
    tasks.filter(t => t.hasEvidence || t.legacyStatus === 'done').map(t => t.id)
  );

  for (const task of tasks) {
    if (task.hasEvidence || task.legacyStatus === 'done') {
      task.status = 'done';
    } else if (task.isClaimed || task.legacyStatus === 'claimed' || task.legacyStatus === 'in-progress') {
      task.status = 'claimed';
    } else if (task.dependsOn.some(dep => !doneSet.has(dep))) {
      task.status = 'blocked';
    } else if (task.legacyStatus) {
      task.status = task.legacyStatus;
    } else {
      task.status = 'todo';
    }
  }

  return tasks;
}

function filterTasksMarkdown(content, filterStatus) {
  if (!filterStatus || filterStatus === 'all') return content;
  const target = String(filterStatus).toLowerCase();
  const normalizedTarget = target === 'in-progress' ? 'claimed' : target;

  const tasks = parseSpecTasks(content);
  if (tasks.length > 0) {
    const matched = tasks.filter(t => t.status === normalizedTarget || t.status === target);
    if (matched.length === 0) {
      return `No tasks found with status "${filterStatus}".`;
    }
    return matched.map(t => `[${t.status.toUpperCase()}] ${t.raw}`).join('\n\n---\n\n');
  }

  // Fallback for table-based tasks.md
  const lines = content.split(/\r?\n/);
  const filteredLines = lines.filter(line => line.trim().startsWith('|') && line.toLowerCase().includes(`| ${target} |`));
  return filteredLines.length > 0 ? filteredLines.join('\n') : `No tasks found with status "${filterStatus}".`;
}

const TOOLS = [
  {
    name: 'get_spec_index',
    description: 'Retrieves the root project index, navigation manifest, and file map from .specs/_index.md.',
    inputSchema: { type: 'object', properties: {}, required: [] }
  },
  {
    name: 'list_spec_files',
    description: 'Lists all available markdown specification files in the .specs directory.',
    inputSchema: { type: 'object', properties: {}, required: [] }
  },
  {
    name: 'get_spec_file',
    description: 'Reads any specification file from the .specs hierarchy (e.g. "foundation/brief.md", "architecture/data_model.md", "contracts/api_contracts.md").',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: {
          type: 'string',
          description: 'Relative path within .specs directory (e.g. "architecture/data_model.md")'
        }
      },
      required: ['filePath']
    }
  },
  {
    name: 'search_specs',
    description: 'Searches across all .specs/**/*.md and strategic_plans/*.md files for a keyword or phrase, returning matching file paths and line snippets.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Case-insensitive search term or identifier (e.g. "US-001", "HelpDesk", "CR-001")' },
        maxResults: { type: 'number', description: 'Maximum matching lines to return (default 40, max 100)' }
      },
      required: ['query']
    }
  },
  {
    name: 'list_spec_tasks',
    description: 'Returns atomic task contracts from .specs/execution/tasks.md with live v2.0.0 status derived from .specs/state/completed/ and git claim refs.',
    inputSchema: {
      type: 'object',
      properties: {
        filterStatus: {
          type: 'string',
          enum: ['all', 'todo', 'claimed', 'blocked', 'in-progress', 'done'],
          description: 'Filter tasks by live or legacy status'
        }
      }
    }
  },
  {
    name: 'get_task_contract',
    description: 'Retrieves a single task contract (e.g. "TASK-001") from .specs/execution/tasks.md along with its live status and completion evidence if present.',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string', description: 'Task identifier (e.g. "TASK-001")' }
      },
      required: ['taskId']
    }
  },
  {
    name: 'get_specs_status',
    description: 'Summarizes live project phase, active milestone, task status counts (todo/claimed/blocked/done), and next unblocked tasks.',
    inputSchema: { type: 'object', properties: {}, required: [] }
  },
  {
    name: 'get_current_state',
    description: 'Reads the active development session state and next unblocked actions from .specs/state/current_state.md.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'append_decision_log',
    description: 'Appends a new Architecture Decision Record (ADR) to .specs/state/decisions_log.md.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Decision title (e.g. ADR-003: Redis for Caching)' },
        context: { type: 'string', description: 'Why this decision was necessary' },
        decision: { type: 'string', description: 'What choice was made' },
        consequences: { type: 'string', description: 'Pros, cons, and downstream effects' }
      },
      required: ['title', 'decision']
    }
  },
  {
    name: 'append_change_request',
    description: 'Appends a structured Change Request (CR-NNN) to .specs/state/change_requests.md following system2specs v2.0.0.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short change title' },
        changeClass: { type: 'string', enum: ['bug', 'technical', 'scope', 'plan'], description: 'Change classification' },
        change: { type: 'string', description: 'Exact change to the exact file/section' },
        why: { type: 'string', description: 'Reason for the change' },
        proposedBy: { type: 'string', description: 'Role or session ID proposing the change' },
        raisedFrom: { type: 'string', description: 'Origin (e.g. TASK-003, planning, human)' },
        impact: { type: 'string', description: 'Affected requirements, tasks, contracts, tests' },
        options: { type: 'string', description: 'Options considered with trade-offs' },
        recommended: { type: 'string', description: 'Recommended option' }
      },
      required: ['title', 'change', 'why']
    }
  },
  {
    name: 'list_strategic_plans',
    description: 'Lists all strategic planning documents generated by SRS Genie (e.g. PRD.md, architecture.md, designs.md, tech_spec.md, project_plan.md).',
    inputSchema: { type: 'object', properties: {}, required: [] }
  },
  {
    name: 'get_strategic_plan',
    description: 'Reads any strategic planning document (e.g. "PRD.md", "architecture.md", "designs.md", "tech_spec.md", "project_plan.md", "roadmap_resourceplan.md", "risk_management.md", "qa.md", "deployment_releaseplan.md").',
    inputSchema: {
      type: 'object',
      properties: {
        filename: {
          type: 'string',
          description: 'Filename of the planning document (e.g. "PRD.md" or "architecture.md")'
        }
      },
      required: ['filename']
    }
  },
  {
    name: 'init_srs_project',
    description: 'Scaffolds a new system2specs v2.0.0 .specs/ hierarchy (and AGENTS.md / CLAUDE.md) in the target workspace so an agent can generate an SRS project locally without web login.',
    inputSchema: {
      type: 'object',
      properties: {
        projectName: { type: 'string', description: 'Human-readable project name' },
        summary: { type: 'string', description: '1-3 sentence product vision summary' },
        profile: { type: 'string', enum: ['Light', 'Standard', 'Deep'], description: 'Spec depth profile (default Standard)' },
        targetDir: { type: 'string', description: 'Optional target directory (defaults to server root)' },
        overwrite: { type: 'boolean', description: 'Overwrite existing scaffold files if present (default false)' }
      },
      required: ['projectName']
    }
  },
  {
    name: 'write_spec_file',
    description: 'Writes or updates a markdown file inside .specs/ or strategic_plans/ (with path-traversal, symlink, and 512 KB size guards).',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Relative path inside .specs/ (e.g. "foundation/brief.md") or "strategic_plans/PRD.md"' },
        content: { type: 'string', description: 'Full markdown content to write (max 512 KB)' },
        overwrite: { type: 'boolean', description: 'Allow overwriting an existing file (default true)' }
      },
      required: ['filePath', 'content']
    }
  }
];

function toolError(id, message) {
  return {
    jsonrpc: '2.0',
    id,
    result: { isError: true, content: [{ type: 'text', text: message }] }
  };
}

function toolSuccess(id, text) {
  return {
    jsonrpc: '2.0',
    id,
    result: { content: [{ type: 'text', text }] }
  };
}

function handleToolCall(id, params) {
  const toolName = params?.name;
  const args = params?.arguments || {};

  try {
    switch (toolName) {
      case 'get_spec_index': {
        const indexPath = path.join(SPECS_DIR, '_index.md');
        const content = fs.existsSync(indexPath)
          ? fs.readFileSync(indexPath, 'utf8')
          : 'Project index not found.';
        return toolSuccess(id, content);
      }

      case 'list_spec_files': {
        const files = collectMarkdownFiles(SPECS_DIR);
        return toolSuccess(id, files.length > 0 ? files.join('\n') : 'No .specs markdown files found.');
      }

      case 'get_spec_file': {
        let baseDir = SPECS_DIR;
        let relPath = String(args.filePath || '').replace(/\\/g, '/');
        if (relPath.startsWith('strategic_plans/')) {
          baseDir = STRATEGIC_PLANS_DIR;
          relPath = relPath.slice('strategic_plans/'.length);
        }

        const check = resolveSafeFile(baseDir, relPath);
        if (!check.safe) {
          return toolError(id, check.reason);
        }
        if (!check.exists) {
          return toolError(id, `Spec file not found: ${args.filePath}`);
        }
        return toolSuccess(id, fs.readFileSync(check.resolvedPath, 'utf8'));
      }

      case 'search_specs': {
        const query = String(args.query || '').trim();
        if (!query) {
          return toolError(id, 'Missing required parameter: query');
        }
        const maxResults = Math.min(Math.max(Number(args.maxResults) || 40, 1), 100);
        const queryLower = query.toLowerCase();
        const matches = [];

        const scanDir = (dir, prefix) => {
          for (const rel of collectMarkdownFiles(dir)) {
            if (matches.length >= maxResults) break;
            const fullPath = path.join(dir, rel);
            const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
            for (let i = 0; i < lines.length; i++) {
              if (lines[i].toLowerCase().includes(queryLower)) {
                matches.push(`${prefix}${rel}:${i + 1}: ${lines[i].trim().slice(0, 180)}`);
                if (matches.length >= maxResults) break;
              }
            }
          }
        };

        scanDir(SPECS_DIR, '.specs/');
        if (fs.existsSync(STRATEGIC_PLANS_DIR)) {
          scanDir(STRATEGIC_PLANS_DIR, 'strategic_plans/');
        }

        return toolSuccess(
          id,
          matches.length > 0 ? matches.join('\n') : `No matches found for "${query}".`
        );
      }

      case 'list_spec_tasks': {
        const tasksPath = path.join(SPECS_DIR, 'execution', 'tasks.md');
        if (!fs.existsSync(tasksPath)) {
          return toolSuccess(id, 'No tasks file found.');
        }
        const raw = fs.readFileSync(tasksPath, 'utf8');
        return toolSuccess(id, filterTasksMarkdown(raw, args.filterStatus));
      }

      case 'get_task_contract': {
        const taskId = String(args.taskId || '').trim().toUpperCase();
        if (!/^TASK-\d+$/.test(taskId)) {
          return toolError(id, 'Invalid taskId format. Expected e.g. "TASK-001".');
        }
        const tasksPath = path.join(SPECS_DIR, 'execution', 'tasks.md');
        if (!fs.existsSync(tasksPath)) {
          return toolError(id, 'No tasks.md file found.');
        }
        const tasks = parseSpecTasks(fs.readFileSync(tasksPath, 'utf8'));
        const task = tasks.find(t => t.id === taskId);
        if (!task) {
          return toolError(id, `Task contract not found: ${taskId}`);
        }
        let output = `Status: ${task.status}\n\n${task.raw}`;
        const evidencePath = path.join(SPECS_DIR, 'state', 'completed', `${taskId}.md`);
        if (fs.existsSync(evidencePath)) {
          output += `\n\n---\n\n## Completion Evidence (${taskId}.md)\n\n${fs.readFileSync(evidencePath, 'utf8')}`;
        }
        return toolSuccess(id, output);
      }

      case 'get_specs_status': {
        const statePath = path.join(SPECS_DIR, 'state', 'current_state.md');
        const tasksPath = path.join(SPECS_DIR, 'execution', 'tasks.md');

        const stateText = fs.existsSync(statePath) ? fs.readFileSync(statePath, 'utf8') : '';
        const extractField = label => {
          const m = stateText.match(new RegExp(`\\*\\*${label}:\\*\\*\\s*([^\\r\\n]+)`, 'i'));
          return m ? m[1].replace(/<!--[\s\S]*?-->/g, '').trim() : 'unknown';
        };

        const tasks = fs.existsSync(tasksPath)
          ? parseSpecTasks(fs.readFileSync(tasksPath, 'utf8'))
          : [];

        const counts = { todo: 0, claimed: 0, blocked: 0, done: 0 };
        const nextTodo = [];
        for (const t of tasks) {
          if (t.status in counts) counts[t.status]++;
          if (t.status === 'todo') nextTodo.push(`${t.id}: ${t.title}`);
        }

        const summary = [
          `Phase: ${extractField('Phase')}`,
          `Profile: ${extractField('Project profile')}`,
          `Autonomy: ${extractField('Autonomy level')}`,
          `Active milestone: ${extractField('Active milestone')}`,
          `Baseline: ${extractField('Baseline')}`,
          `Tasks (${tasks.length} total): ${counts.todo} todo, ${counts.claimed} claimed, ${counts.blocked} blocked, ${counts.done} done`,
          `Next unblocked tasks:\n${nextTodo.length > 0 ? nextTodo.map(s => `- ${s}`).join('\n') : '- (none)'}`
        ].join('\n');

        return toolSuccess(id, summary);
      }

      case 'get_current_state': {
        const statePath = path.join(SPECS_DIR, 'state', 'current_state.md');
        const content = fs.existsSync(statePath)
          ? fs.readFileSync(statePath, 'utf8')
          : 'No current state file found.';
        return toolSuccess(id, content);
      }

      case 'append_decision_log': {
        const title = String(args.title || '').slice(0, 150).replace(/[\r\n]/g, ' ').trim();
        const context = String(args.context || 'N/A').slice(0, 3000);
        const decision = String(args.decision || '').slice(0, 3000).trim();
        const consequences = String(args.consequences || 'None noted').slice(0, 3000);

        if (!title || !decision) {
          return toolError(id, 'Missing required parameters: title and decision are mandatory.');
        }

        const adrPath = path.join(SPECS_DIR, 'state', 'decisions_log.md');
        fs.mkdirSync(path.dirname(adrPath), { recursive: true });
        const date = new Date().toISOString().split('T')[0];
        const newEntry = `\n\n### ${title}\n- **Date:** ${date}\n- **Context:** ${context}\n- **Decision:** ${decision}\n- **Consequences:** ${consequences}\n`;
        fs.appendFileSync(adrPath, newEntry, 'utf8');
        return toolSuccess(id, `Appended decision record: ${title}`);
      }

      case 'append_change_request': {
        const title = String(args.title || '').slice(0, 150).replace(/[\r\n]/g, ' ').trim();
        const change = String(args.change || '').slice(0, 3000).trim();
        const why = String(args.why || '').slice(0, 3000).trim();
        if (!title || !change || !why) {
          return toolError(id, 'Missing required parameters: title, change, and why are mandatory.');
        }

        const crPath = path.join(SPECS_DIR, 'state', 'change_requests.md');
        fs.mkdirSync(path.dirname(crPath), { recursive: true });
        const existing = fs.existsSync(crPath) ? fs.readFileSync(crPath, 'utf8') : '';
        const nums = Array.from(existing.matchAll(/^##\s+CR-(\d+)/gm)).map(m => Number(m[1]));
        const nextNum = (nums.length > 0 ? Math.max(...nums) : 0) + 1;
        const crId = `CR-${String(nextNum).padStart(3, '0')}`;
        const date = new Date().toISOString().split('T')[0];
        const changeClass = ['bug', 'technical', 'scope', 'plan'].includes(args.changeClass)
          ? args.changeClass
          : 'technical';

        const entry = [
          '',
          `## ${crId}: ${title}`,
          'Status: proposed',
          `Class: ${changeClass}`,
          `Proposed by: ${String(args.proposedBy || 'mcp-agent').slice(0, 80)}   Date: ${date}   Raised from: ${String(args.raisedFrom || 'build').slice(0, 80)}`,
          `Change: ${change}`,
          `Why: ${why}`,
          `Impact analysis: ${String(args.impact || 'TBD').slice(0, 1500)}`,
          `Options: ${String(args.options || 'Proposed change vs. status quo').slice(0, 1500)}`,
          `Recommended: ${String(args.recommended || 'Approve proposed change').slice(0, 500)}`,
          'Decision: pending',
          'Outcome: pending',
          ''
        ].join('\n');

        fs.appendFileSync(crPath, entry, 'utf8');
        return toolSuccess(id, `Appended change request ${crId}: ${title}`);
      }

      case 'list_strategic_plans': {
        if (!fs.existsSync(STRATEGIC_PLANS_DIR)) {
          return toolSuccess(id, 'No strategic_plans directory found.');
        }
        const files = collectMarkdownFiles(STRATEGIC_PLANS_DIR);
        return toolSuccess(id, files.length > 0 ? files.join('\n') : 'No strategic planning documents found.');
      }

      case 'get_strategic_plan': {
        const rawFilename = String(args.filename || '');
        const filename = path.basename(rawFilename.replace(/\\/g, '/'));
        if (!filename || !filename.endsWith('.md')) {
          return toolError(id, 'Invalid planning document filename. Must end with .md.');
        }
        const check = resolveSafeFile(STRATEGIC_PLANS_DIR, filename);
        if (!check.safe) {
          return toolError(id, check.reason);
        }
        if (!check.exists) {
          return toolError(id, `Planning document not found: ${filename}`);
        }
        return toolSuccess(id, fs.readFileSync(check.resolvedPath, 'utf8'));
      }

      case 'init_srs_project': {
        const projectName = String(args.projectName || '').slice(0, 120).replace(/[\r\n]/g, ' ').trim();
        if (!projectName) {
          return toolError(id, 'Missing required parameter: projectName');
        }
        const summary = String(args.summary || 'Generated via SRS Genie MCP').slice(0, 2000).trim();
        const profile = ['Light', 'Standard', 'Deep'].includes(args.profile) ? args.profile : 'Standard';
        const overwrite = Boolean(args.overwrite);
        const targetRoot = args.targetDir ? path.resolve(String(args.targetDir)) : ROOT_DIR;
        const targetSpecs = path.join(targetRoot, '.specs');
        const today = new Date().toISOString().split('T')[0];

        const scaffold = {
          'AGENTS.md': `# AGENTS.md — ${projectName}\n\nRead \`.specs/_index.md\` and \`.specs/state/current_state.md\` before editing.\n`,
          'CLAUDE.md': `# CLAUDE.md\n\nFollow \`AGENTS.md\` and \`.specs/_index.md\`.\n`,
          '.specs/_index.md': `---\ntier: entry\nrole: navigation-manifest-and-regeneration-rules\nupdated: ${today}\n---\n\n# Project index\n\n**${projectName}** — ${summary}\n\n**Profile:** ${profile}\n`,
          '.specs/foundation/brief.md': `---\ntier: 0\nrole: project-brief\nupdated: ${today}\n---\n\n# Project Brief: ${projectName}\n\n${summary}\n\n- **Profile:** ${profile}\n`,
          '.specs/state/current_state.md': `---\nrole: project-state-and-handoff-ledger\nupdated: ${today}\n---\n\n# Current State\n\n**Phase:** \`planning\`\n**Planning stage:** P0\n**Project profile:** \`${profile}\`\n**Autonomy level:** \`A2\`\n**Active milestone:** \`M0\`\n**Baseline:** none\n`,
          '.specs/execution/tasks.md': `---\ntier: 5\nrole: task-contracts\nupdated: ${today}\n---\n\n# Task Contracts\n\n*(No tasks decomposed yet.)*\n`,
          '.specs/state/decisions_log.md': `# Architecture Decisions Log\n`,
          '.specs/state/change_requests.md': `# Change requests\n`
        };

        const created = [];
        const skipped = [];
        fs.mkdirSync(targetSpecs, { recursive: true });
        for (const [rel, body] of Object.entries(scaffold)) {
          const dest = path.join(targetRoot, rel);
          if (fs.existsSync(dest) && !overwrite) {
            skipped.push(rel);
            continue;
          }
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.writeFileSync(dest, body, 'utf8');
          created.push(rel);
        }

        return toolSuccess(
          id,
          `Initialized ${projectName} (${profile}) in ${targetRoot}\nCreated (${created.length}): ${created.join(', ') || 'none'}\nSkipped (${skipped.length}): ${skipped.join(', ') || 'none'}`
        );
      }

      case 'write_spec_file': {
        const rawPath = String(args.filePath || '').replace(/\\/g, '/').trim();
        const content = typeof args.content === 'string' ? args.content : '';
        const overwrite = args.overwrite !== false;
        if (!rawPath || !rawPath.endsWith('.md')) {
          return toolError(id, 'Invalid filePath: must be a relative .md path.');
        }
        if (Buffer.byteLength(content, 'utf8') > 512 * 1024) {
          return toolError(id, 'Payload too large: maximum 512 KB per spec file.');
        }

        let baseDir = SPECS_DIR;
        let relPath = rawPath;
        if (relPath.startsWith('strategic_plans/')) {
          baseDir = STRATEGIC_PLANS_DIR;
          relPath = relPath.slice('strategic_plans/'.length);
        }

        if (relPath.includes('\0') || path.isAbsolute(relPath)) {
          return toolError(id, 'Access denied: Illegal path traversal detected');
        }
        const lexicalTarget = path.resolve(baseDir, relPath);
        const lexicalRel = path.relative(baseDir, lexicalTarget);
        if (lexicalRel.startsWith('..') || path.isAbsolute(lexicalRel) || lexicalRel === '') {
          return toolError(id, 'Access denied: Illegal path traversal detected');
        }

        fs.mkdirSync(baseDir, { recursive: true });
        const realBase = fs.realpathSync(baseDir);
        const parentDir = path.dirname(lexicalTarget);
        fs.mkdirSync(parentDir, { recursive: true });
        const realParent = fs.realpathSync(parentDir);
        const parentRel = path.relative(realBase, realParent);
        if (parentRel.startsWith('..') || path.isAbsolute(parentRel)) {
          return toolError(id, 'Access denied: Symlink target outside allowed directory');
        }

        if (fs.existsSync(lexicalTarget)) {
          if (!overwrite) {
            return toolError(id, `File already exists and overwrite=false: ${rawPath}`);
          }
          const realTarget = fs.realpathSync(lexicalTarget);
          const targetRel = path.relative(realBase, realTarget);
          if (targetRel.startsWith('..') || path.isAbsolute(targetRel)) {
            return toolError(id, 'Access denied: Symlink target outside allowed directory');
          }
        }

        fs.writeFileSync(lexicalTarget, content, 'utf8');
        return toolSuccess(id, `Wrote ${rawPath} (${Buffer.byteLength(content, 'utf8')} bytes)`);
      }

      default:
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Tool not found: ${toolName}` }
        };
    }
  } catch (err) {
    return toolError(id, `Execution failed: ${err.message}`);
  }
}

function handleResourcesList(id) {
  const resources = [];
  for (const rel of collectMarkdownFiles(SPECS_DIR)) {
    resources.push({
      uri: `srs://specs/${rel}`,
      name: rel,
      mimeType: 'text/markdown'
    });
  }
  for (const rel of collectMarkdownFiles(STRATEGIC_PLANS_DIR)) {
    resources.push({
      uri: `srs://strategic_plans/${rel}`,
      name: `strategic_plans/${rel}`,
      mimeType: 'text/markdown'
    });
  }
  return { jsonrpc: '2.0', id, result: { resources } };
}

function handleResourceRead(id, params) {
  const uri = params?.uri;
  if (!uri || typeof uri !== 'string') {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32602, message: 'Invalid params: uri is required' }
    };
  }

  let baseDir = null;
  let relPath = null;
  if (uri.startsWith('srs://specs/')) {
    baseDir = SPECS_DIR;
    relPath = uri.slice('srs://specs/'.length);
  } else if (uri.startsWith('srs://strategic_plans/')) {
    baseDir = STRATEGIC_PLANS_DIR;
    relPath = uri.slice('srs://strategic_plans/'.length);
  } else {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32602, message: `Unsupported resource URI scheme: ${uri}` }
    };
  }

  const check = resolveSafeFile(baseDir, relPath);
  if (!check.safe || !check.exists) {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32002, message: `Resource not found: ${uri}` }
    };
  }

  return {
    jsonrpc: '2.0',
    id,
    result: {
      contents: [
        {
          uri,
          mimeType: 'text/markdown',
          text: fs.readFileSync(check.resolvedPath, 'utf8')
        }
      ]
    }
  };
}

function handleRequest(request) {
  if (!request || typeof request !== 'object' || Array.isArray(request) || typeof request.method !== 'string') {
    return {
      jsonrpc: '2.0',
      id: request?.id ?? null,
      error: { code: -32600, message: 'Invalid Request' }
    };
  }

  const { id, method, params } = request;
  const isNotification = id === undefined || id === null;

  // 1. Rate Limiting Check
  if (!checkRateLimit()) {
    return isNotification
      ? null
      : {
          jsonrpc: '2.0',
          id,
          error: { code: -32000, message: 'Rate limit exceeded: Maximum 120 requests per minute.' }
        };
  }

  // 2. Authentication Check for data-access methods
  if ((method === 'tools/call' || method === 'resources/read') && REQUIRED_KEY) {
    const presentedKey = getPresentedApiKey(request, params);
    if (!verifyApiKey(presentedKey)) {
      return isNotification
        ? null
        : {
            jsonrpc: '2.0',
            id,
            error: { code: -32001, message: 'Unauthorized: Invalid or missing SRS Genie MCP key' }
          };
    }
  }

  // Notifications (no `id`) must never receive a JSON-RPC response
  if (isNotification) {
    return null;
  }

  switch (method) {
    case 'initialize':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {}, resources: {} },
          serverInfo: {
            name: 'srs-genie-mcp-server',
            version: '2.0.0'
          }
        }
      };

    case 'ping':
      return { jsonrpc: '2.0', id, result: {} };

    case 'tools/list':
      return { jsonrpc: '2.0', id, result: { tools: TOOLS } };

    case 'tools/call':
      return handleToolCall(id, params);

    case 'resources/list':
      return handleResourcesList(id);

    case 'resources/read':
      return handleResourceRead(id, params);

    default:
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` }
      };
  }
}

// Stdio JSON-RPC Stream
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: false });

rl.on('line', line => {
  if (!line.trim()) return;
  try {
    const request = JSON.parse(line);
    const response = handleRequest(request);
    if (response) {
      process.stdout.write(JSON.stringify(response) + '\n');
    }
  } catch (err) {
    const parseError = {
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: `Parse error: ${err.message}` }
    };
    process.stdout.write(JSON.stringify(parseError) + '\n');
  }
});
