#!/usr/bin/env node

/**
 * SRS Genie Model Context Protocol (MCP) Server
 * Implements MCP JSON-RPC 2.0 specification over STDIO (protocolVersion 2024-11-05).
 * Hardened with SHA-256 token verification, symlink-aware path traversal defenses,
 * deterministic project root resolution, and sliding-window rate limiting.
 */

import fs from 'fs';
import path from 'path';
import readline from 'readline';
import crypto from 'crypto';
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
 * Returns `{ safe: boolean, resolvedPath?: string, reason?: string }`.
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

  // Verify realpath to block symlink escapes outside baseDir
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
 * Filters `.specs/execution/tasks.md` sections or table rows by status.
 */
function filterTasksMarkdown(content, filterStatus) {
  if (!filterStatus || filterStatus === 'all') return content;
  const target = String(filterStatus).toLowerCase();

  // Check if markdown uses `### TASK-...` sections (ignoring fenced template examples)
  const strippedFences = content.replace(/```[\s\S]*?```/g, '');
  const sectionRegex = /^###\s+.+$/gm;
  if (sectionRegex.test(strippedFences)) {
    const parts = strippedFences.split(/(?=^###\s+)/m);
    const matched = parts.filter(part => {
      if (!part.startsWith('### ')) return false;
      const statusMatch = part.match(/^\s*(?:-\s*)?\*\*Status:\*\*\s*([a-zA-Z0-9_-]+)/im);
      return statusMatch && statusMatch[1].toLowerCase() === target;
    });
    if (matched.length === 0) {
      return `No tasks found with status "${filterStatus}".`;
    }
    return matched.join('\n').trim();
  }

  // Fallback: filter markdown table rows containing the status token
  const lines = content.split(/\r?\n/);
  const filteredLines = lines.filter(line => {
    if (!line.trim().startsWith('|')) return false;
    return line.toLowerCase().includes(`| ${target} |`);
  });
  return filteredLines.length > 0
    ? filteredLines.join('\n')
    : `No tasks found with status "${filterStatus}".`;
}

const TOOLS = [
  {
    name: 'get_spec_index',
    description: 'Retrieves the root project index, navigation manifest, and file map from .specs/_index.md.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'list_spec_files',
    description: 'Lists all available markdown specification files in the .specs directory.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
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
    name: 'list_spec_tasks',
    description: 'Returns the list of atomic development tasks, complexity ratings, and status from .specs/execution/tasks.md.',
    inputSchema: {
      type: 'object',
      properties: {
        filterStatus: {
          type: 'string',
          enum: ['all', 'todo', 'in-progress', 'done'],
          description: 'Filter tasks by status'
        }
      }
    }
  },
  {
    name: 'get_current_state',
    description: 'Reads the active development session state and next unblocked actions from .specs/state/current_state.md.',
    inputSchema: {
      type: 'object',
      properties: {}
    }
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
    name: 'list_strategic_plans',
    description: 'Lists all strategic planning documents generated by SRS Genie (e.g. PRD.md, architecture.md, designs.md, tech_spec.md, project_plan.md).',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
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

      case 'list_spec_tasks': {
        const tasksPath = path.join(SPECS_DIR, 'execution', 'tasks.md');
        if (!fs.existsSync(tasksPath)) {
          return toolSuccess(id, 'No tasks file found.');
        }
        const raw = fs.readFileSync(tasksPath, 'utf8');
        return toolSuccess(id, filterTasksMarkdown(raw, args.filterStatus));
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
            version: '1.2.0'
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
