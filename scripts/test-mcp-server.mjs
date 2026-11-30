#!/usr/bin/env node

/**
 * Automated STDIO integration tests for mcp/server.mjs
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SERVER_PATH = path.join(ROOT_DIR, 'mcp', 'server.mjs');

function runMcpSession(messages, options = {}) {
  const input = messages
    .map(m => (typeof m === 'string' ? m : JSON.stringify(m)))
    .join('\n') + '\n';

  const result = spawnSync(
    process.execPath,
    [SERVER_PATH, ...(options.args || [])],
    {
      input,
      encoding: 'utf8',
      cwd: options.cwd || ROOT_DIR,
      env: { ...process.env, ...(options.env || {}) }
    }
  );

  assert.equal(result.status, 0, `Server exited with ${result.status}: ${result.stderr}`);
  const lines = result.stdout
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);

  return lines.map(line => JSON.parse(line));
}

// 1. Handshake, ping, notifications, tools, resources, path safety, task filtering, parse error
{
  const responses = runMcpSession([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 99 } },
    { jsonrpc: '2.0', id: 2, method: 'ping' },
    { jsonrpc: '2.0', id: 3, method: 'tools/list' },
    { jsonrpc: '2.0', id: 4, method: 'resources/list' },
    { jsonrpc: '2.0', id: 5, method: 'resources/read', params: { uri: 'srs://specs/_index.md' } },
    { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'list_spec_files', arguments: {} } },
    { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'get_spec_file', arguments: { filePath: 'foundation' } } },
    { jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'get_spec_file', arguments: { filePath: '../package.json' } } },
    { jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'get_spec_file', arguments: { filePath: 'foundation/brief.md\0.txt' } } },
    { jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'list_spec_tasks', arguments: { filterStatus: 'todo' } } },
    { jsonrpc: '2.0', id: 11, method: 'tools/call', params: { name: 'list_spec_tasks', arguments: { filterStatus: 'done' } } },
    '{not-valid-json'
  ]);

  const byId = new Map(responses.map(r => [r.id, r]));
  assert.equal(responses.length, 12, 'Notifications must not emit responses');

  // initialize & ping
  assert.equal(byId.get(1).result.serverInfo.name, 'srs-genie-mcp-server');
  assert.deepEqual(byId.get(2).result, {});

  // tools/list includes list_spec_files
  const toolNames = byId.get(3).result.tools.map(t => t.name);
  assert.ok(toolNames.includes('list_spec_files'));
  assert.equal(toolNames.length, 8);

  // resources/list & resources/read
  const resources = byId.get(4).result.resources;
  assert.ok(resources.some(r => r.uri === 'srs://specs/_index.md'));
  assert.ok(byId.get(5).result.contents[0].text.includes('Project Index'));

  // list_spec_files
  assert.ok(byId.get(6).result.content[0].text.includes('foundation/brief.md'));

  // directory & traversal blocks
  assert.equal(byId.get(7).result.isError, true);
  assert.ok(byId.get(7).result.content[0].text.includes('directory'));
  assert.equal(byId.get(8).result.isError, true);
  assert.ok(byId.get(8).result.content[0].text.includes('traversal'));
  assert.equal(byId.get(9).result.isError, true);

  // filterStatus
  assert.ok(byId.get(10).result.content[0].text.includes('TASK-001'));
  assert.ok(byId.get(11).result.content[0].text.includes('No tasks found with status "done"'));

  // parse error (-32700)
  const parseErr = responses[responses.length - 1];
  assert.equal(parseErr.id, null);
  assert.equal(parseErr.error.code, -32700);
}

// 2. External cwd resolution (simulating IDE launch from temp/home dir)
{
  const responses = runMcpSession(
    [{ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_spec_index', arguments: {} } }],
    { cwd: os.tmpdir() }
  );
  assert.ok(responses[0].result.content[0].text.includes('Project Index'));
}

// 3. Auth enforcement: reject missing key, accept SRS_GENIE_API_KEY & --key=
{
  const rejected = runMcpSession(
    [{ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_spec_index', arguments: {} } }],
    { env: { SRS_MCP_KEY: 'secret_123', SRS_GENIE_API_KEY: '' } }
  );
  assert.equal(rejected[0].error.code, -32001);

  const acceptedEnv = runMcpSession(
    [{ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_spec_index', arguments: {} } }],
    { env: { SRS_MCP_KEY: 'secret_123', SRS_GENIE_API_KEY: 'secret_123' } }
  );
  assert.ok(acceptedEnv[0].result.content[0].text.includes('Project Index'));

  const acceptedCli = runMcpSession(
    [{ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_spec_index', arguments: {} } }],
    { args: ['--key', 'secret_123'], env: { SRS_MCP_KEY: 'secret_123', SRS_GENIE_API_KEY: '' } }
  );
  assert.ok(acceptedCli[0].result.content[0].text.includes('Project Index'));
}

// 4. Rate limit enforcement (121st request returns -32000)
{
  const batch = Array.from({ length: 121 }, (_, idx) => ({
    jsonrpc: '2.0',
    id: idx + 1,
    method: 'ping'
  }));
  const responses = runMcpSession(batch);
  assert.equal(responses.length, 121);
  assert.deepEqual(responses[119].result, {});
  assert.equal(responses[120].error.code, -32000);
}

console.log('All MCP server STDIO tests passed (protocol, resources, path safety, cwd, auth, rate limit).');
