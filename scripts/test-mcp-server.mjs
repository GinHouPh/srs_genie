#!/usr/bin/env node

/**
 * Automated STDIO integration tests for mcp/server.mjs (v2.0.0 / system2specs v2.0.0)
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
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

// 1. Handshake, ping, notifications, 12 tools, resources, path safety, v2.0.0 tools, parse error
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
    { jsonrpc: '2.0', id: 12, method: 'tools/call', params: { name: 'search_specs', arguments: { query: 'HelpDesk' } } },
    { jsonrpc: '2.0', id: 13, method: 'tools/call', params: { name: 'get_task_contract', arguments: { taskId: 'TASK-001' } } },
    { jsonrpc: '2.0', id: 14, method: 'tools/call', params: { name: 'get_specs_status', arguments: {} } },
    '{not-valid-json'
  ]);

  const byId = new Map(responses.map(r => [r.id, r]));
  assert.equal(responses.length, 15, 'Notifications must not emit responses');

  // initialize & ping
  assert.equal(byId.get(1).result.serverInfo.name, 'srs-genie-mcp-server');
  assert.equal(byId.get(1).result.serverInfo.version, '2.0.0');
  assert.deepEqual(byId.get(2).result, {});

  // tools/list includes all 14 tools
  const toolNames = byId.get(3).result.tools.map(t => t.name);
  for (const expected of ['list_spec_files', 'search_specs', 'get_task_contract', 'get_specs_status', 'append_change_request', 'init_srs_project', 'write_spec_file']) {
    assert.ok(toolNames.includes(expected), `Missing tool: ${expected}`);
  }
  assert.equal(toolNames.length, 14);

  // resources/list & resources/read
  const resources = byId.get(4).result.resources;
  assert.ok(resources.some(r => r.uri === 'srs://specs/_index.md'));
  assert.ok(byId.get(5).result.contents[0].text.toLowerCase().includes('project index'));

  // list_spec_files
  assert.ok(byId.get(6).result.content[0].text.includes('foundation/brief.md'));

  // directory & traversal blocks
  assert.equal(byId.get(7).result.isError, true);
  assert.ok(byId.get(7).result.content[0].text.includes('directory'));
  assert.equal(byId.get(8).result.isError, true);
  assert.ok(byId.get(8).result.content[0].text.includes('traversal'));
  assert.equal(byId.get(9).result.isError, true);

  // v2.0.0 live task status filtering (TASK-001 has no Depends on -> todo)
  assert.ok(byId.get(10).result.content[0].text.includes('TASK-001'));
  assert.ok(byId.get(11).result.content[0].text.includes('No tasks found with status "done"'));

  // search_specs, get_task_contract, get_specs_status
  assert.ok(byId.get(12).result.content[0].text.includes('.specs/'));
  assert.ok(byId.get(13).result.content[0].text.includes('TASK-001'));
  assert.ok(byId.get(14).result.content[0].text.includes('Phase:'));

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
  assert.ok(responses[0].result.content[0].text.toLowerCase().includes('project index'));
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
  assert.ok(acceptedEnv[0].result.content[0].text.toLowerCase().includes('project index'));

  const acceptedCli = runMcpSession(
    [{ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_spec_index', arguments: {} } }],
    { args: ['--key', 'secret_123'], env: { SRS_MCP_KEY: 'secret_123', SRS_GENIE_API_KEY: '' } }
  );
  assert.ok(acceptedCli[0].result.content[0].text.toLowerCase().includes('project index'));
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

// 5. Headless SRS project scaffolding & write_spec_file in isolated temp dir
{
  const tmpProject = fs.mkdtempSync(path.join(os.tmpdir(), 'srs-mcp-init-'));
  try {
    const responses = runMcpSession(
      [
        {
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'init_srs_project',
            arguments: { projectName: 'Headless Demo', summary: 'Created without web login', profile: 'Light' }
          }
        },
        {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: {
            name: 'write_spec_file',
            arguments: { filePath: 'foundation/brief.md', content: '# Brief\n\nUpdated', overwrite: false }
          }
        },
        {
          jsonrpc: '2.0',
          id: 3,
          method: 'tools/call',
          params: {
            name: 'write_spec_file',
            arguments: { filePath: 'domain/user_stories.md', content: '# Stories\n\n- US-001' }
          }
        },
        {
          jsonrpc: '2.0',
          id: 4,
          method: 'tools/call',
          params: {
            name: 'write_spec_file',
            arguments: { filePath: '../escape.md', content: 'bad' }
          }
        }
      ],
      { args: [`--root=${tmpProject}`] }
    );

    assert.ok(responses[0].result.content[0].text.includes('Initialized Headless Demo'));
    assert.ok(fs.existsSync(path.join(tmpProject, '.specs', '_index.md')));
    assert.equal(responses[1].result.isError, true, 'overwrite=false must reject existing file');
    assert.ok(responses[2].result.content[0].text.includes('Wrote domain/user_stories.md'));
    assert.equal(responses[3].result.isError, true, 'traversal write must be rejected');
  } finally {
    fs.rmSync(tmpProject, { recursive: true, force: true });
  }
}

console.log('All MCP server v2.0.0 STDIO tests passed (protocol, resources, search, tasks, headless init/write, path safety, cwd, auth, rate limit).');
