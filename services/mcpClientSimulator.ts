import { McpApiKey } from '../types';
import { saasStore } from './saasStore';

export interface McpToolCallResult {
  tool: string;
  args: any;
  resultText: string;
  status: 'success' | 'error';
  executionTimeMs: number;
}

/**
 * Simulates and executes MCP tool calls against current spec state
 */
export function executeMcpToolCall(
  toolName: string,
  args: Record<string, any>,
  specs: Record<string, string>,
  strategicPlans?: Record<string, string>
): McpToolCallResult {
  const start = performance.now();

  try {
    let resultText = '';

    switch (toolName) {
      case 'get_spec_index': {
        resultText = specs['_index.md'] || 'Project index not found in current spec suite.';
        break;
      }
      case 'list_spec_files': {
        const files = Object.keys(specs).filter(k => k.endsWith('.md')).sort();
        resultText = files.length > 0 ? files.join('\n') : 'No .specs markdown files found in current session.';
        break;
      }
      case 'search_specs': {
        const query = String(args.query || '').trim();
        if (!query) throw new Error('Missing parameter: query');
        const queryLower = query.toLowerCase();
        const maxResults = Math.min(Math.max(Number(args.maxResults) || 40, 1), 100);
        const matches: string[] = [];
        for (const [filePath, content] of Object.entries(specs)) {
          if (matches.length >= maxResults) break;
          const lines = content.split(/\r?\n/);
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].toLowerCase().includes(queryLower)) {
              matches.push(`.specs/${filePath}:${i + 1}: ${lines[i].trim().slice(0, 180)}`);
              if (matches.length >= maxResults) break;
            }
          }
        }
        resultText = matches.length > 0 ? matches.join('\n') : `No matches found for "${query}".`;
        break;
      }
      case 'get_task_contract': {
        const taskId = String(args.taskId || '').trim().toUpperCase();
        if (!/^TASK-\d+$/.test(taskId)) throw new Error('Invalid taskId format. Expected e.g. "TASK-001".');
        const tasksMd = specs['execution/tasks.md'] || '';
        const parts = tasksMd.replace(/```[\s\S]*?```/g, '').split(/(?=^###\s+TASK-\d+)/gm);
        const found = parts.find(p => new RegExp(`^###\\s+${taskId}\\b`, 'i').test(p));
        if (!found) throw new Error(`Task contract not found: ${taskId}`);
        const evidence = specs[`state/completed/${taskId}.md`];
        resultText = evidence ? `${found.trim()}\n\n---\n\n## Completion Evidence\n\n${evidence}` : found.trim();
        break;
      }
      case 'get_specs_status': {
        const stateMd = specs['state/current_state.md'] || '';
        const phase = stateMd.match(/\*\*Phase:\*\*\s*([^\r\n]+)/i)?.[1]?.replace(/<!--[\s\S]*?-->/g, '').trim() || 'unknown';
        const milestone = stateMd.match(/\*\*Active milestone:\*\*\s*([^\r\n]+)/i)?.[1]?.replace(/<!--[\s\S]*?-->/g, '').trim() || 'unknown';
        const taskHeaders = Array.from((specs['execution/tasks.md'] || '').replace(/```[\s\S]*?```/g, '').matchAll(/^###\s+(TASK-\d+)\s*:\s*(.+)$/gm));
        const doneCount = taskHeaders.filter(m => Boolean(specs[`state/completed/${m[1].toUpperCase()}.md`])).length;
        resultText = `Phase: ${phase}\nActive milestone: ${milestone}\nSpec files: ${Object.keys(specs).length}\nTasks: ${taskHeaders.length} total (${doneCount} done)`;
        break;
      }
      case 'append_change_request': {
        const title = String(args.title || '').trim();
        const change = String(args.change || '').trim();
        const why = String(args.why || '').trim();
        if (!title || !change || !why) throw new Error('Missing required parameters: title, change, and why.');
        const date = new Date().toISOString().split('T')[0];
        const existing = specs['state/change_requests.md'] || '# Change requests\n';
        const nums = Array.from(existing.matchAll(/^##\s+CR-(\d+)/gm)).map(m => Number(m[1]));
        const crId = `CR-${String((nums.length > 0 ? Math.max(...nums) : 0) + 1).padStart(3, '0')}`;
        const entry = `\n## ${crId}: ${title}\nStatus: proposed\nClass: ${args.changeClass || 'technical'}\nProposed by: mcp-web-client   Date: ${date}\nChange: ${change}\nWhy: ${why}\nDecision: pending\nOutcome: pending\n`;
        specs['state/change_requests.md'] = existing + entry;
        resultText = `Appended change request ${crId}: ${title}`;
        break;
      }
      case 'get_spec_file': {
        const filePath = args.filePath as string;
        if (!filePath) throw new Error('Missing parameter: filePath');
        let content = specs[filePath];
        if (!content && strategicPlans) {
          const stripped = filePath.replace(/^strategic_plans\//, '');
          if (strategicPlans[stripped]) {
            content = strategicPlans[stripped];
          }
        }
        if (!content) throw new Error(`Spec file "${filePath}" not found in .specs suite.`);
        resultText = content;
        break;
      }
      case 'list_spec_tasks': {
        resultText = specs['execution/tasks.md'] || 'No tasks file available.';
        break;
      }
      case 'get_current_state': {
        resultText = specs['state/current_state.md'] || 'No current state file available.';
        break;
      }
      case 'list_strategic_plans': {
        if (!strategicPlans || Object.keys(strategicPlans).length === 0) {
          resultText = 'No strategic planning documents found in current session.';
        } else {
          resultText = Object.keys(strategicPlans).join('\n');
        }
        break;
      }
      case 'get_strategic_plan': {
        const filename = (args.filename as string) || (args.filePath as string) || '';
        if (!filename) throw new Error('Missing parameter: filename');
        const stripped = filename.replace(/^strategic_plans\//, '');
        const plan = strategicPlans?.[stripped] || strategicPlans?.[filename];
        if (!plan) throw new Error(`Strategic planning document "${filename}" not found.`);
        resultText = plan;
        break;
      }
      case 'append_decision_log': {
        const title = args.title || 'Untitled Decision';
        const decision = args.decision || 'No decision text provided.';
        const context = args.context || 'Recorded via MCP Live Sync.';
        const date = new Date().toISOString().split('T')[0];
        const entry = `\n\n### ${title}\n- **Date:** ${date}\n- **Context:** ${context}\n- **Decision:** ${decision}\n`;
        specs['state/decisions_log.md'] = (specs['state/decisions_log.md'] || '') + entry;
        resultText = `Decision successfully recorded: ${title}`;
        break;
      }
      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }

    const duration = Math.round(performance.now() - start);

    saasStore.addSessionLog({
      agentName: 'MCP Web Client',
      method: 'tools/call',
      resourceOrTool: `${toolName}: ${JSON.stringify(args)}`,
      status: '200 OK',
      durationMs: duration
    });

    return {
      tool: toolName,
      args,
      resultText,
      status: 'success',
      executionTimeMs: duration
    };
  } catch (err: any) {
    const duration = Math.round(performance.now() - start);

    saasStore.addSessionLog({
      agentName: 'MCP Web Client',
      method: 'tools/call',
      resourceOrTool: `${toolName}: ${err.message}`,
      status: '500 ERROR',
      durationMs: duration
    });

    return {
      tool: toolName,
      args,
      resultText: `Error: ${err.message}`,
      status: 'error',
      executionTimeMs: duration
    };
  }
}

/**
 * Generates MCP client configuration files for various AI tools
 */
export type McpTransportMode = 'cloud_sse' | 'npx_portable' | 'local_stdio';

export function getEffectiveEndpoint(): string {
  if (typeof window !== 'undefined' && window.location) {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (!isLocal) {
      return window.location.origin;
    }
  }
  return 'https://api.srsgenie.ai';
}

export function generateAgentMcpConfig(
  key: McpApiKey,
  mode: McpTransportMode = 'cloud_sse',
  repoPath: string = 'd:/PROJECTS/srs_genie'
): {
  cursorJson: string;
  claudeJson: string;
  windsurfJson: string;
  cliCommand: string;
  endpointUrl: string;
} {
  const isBrowser = typeof window !== 'undefined' && Boolean(window.location);
  const currentOrigin = isBrowser ? window.location.origin : 'https://api.srsgenie.ai';
  const isLocalHost = isBrowser && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  
  const liveBase = isLocalHost ? 'https://api.srsgenie.ai' : currentOrigin;
  const sseEndpoint = `${liveBase}/api/mcp`;
  const serverPath = `${repoPath.replace(/\\/g, '/')}/mcp/server.mjs`;

  if (mode === 'cloud_sse') {
    // Native Remote SSE configuration for live cloud deployment
    const cursorConfig = {
      mcpServers: {
        'srs-genie-cloud': {
          url: sseEndpoint,
          headers: {
            Authorization: `Bearer ${key.key}`
          }
        }
      }
    };

    const claudeConfig = {
      mcpServers: {
        'srs-genie': {
          url: sseEndpoint,
          headers: {
            Authorization: `Bearer ${key.key}`
          }
        }
      }
    };

    const windsurfConfig = {
      mcpServers: {
        'srs-genie': {
          url: sseEndpoint,
          headers: {
            Authorization: `Bearer ${key.key}`
          }
        }
      }
    };

    return {
      cursorJson: JSON.stringify(cursorConfig, null, 2),
      claudeJson: JSON.stringify(claudeConfig, null, 2),
      windsurfJson: JSON.stringify(windsurfConfig, null, 2),
      cliCommand: `curl -H "Authorization: Bearer ${key.key}" ${sseEndpoint}`,
      endpointUrl: sseEndpoint
    };
  }

  if (mode === 'npx_portable') {
    // Portable NPX bridge that works on any user machine without hardcoded paths
    const cursorConfig = {
      mcpServers: {
        'srs-genie-specs': {
          command: 'npx',
          args: ['-y', 'srs-genie-mcp@latest'],
          env: {
            SRS_GENIE_API_KEY: key.key,
            SRS_GENIE_ENDPOINT: liveBase,
            SRS_PROJECT_ID: key.projectId
          }
        }
      }
    };

    const claudeConfig = {
      mcpServers: {
        'srs-genie': {
          command: 'npx',
          args: ['-y', 'srs-genie-mcp@latest'],
          env: {
            SRS_GENIE_API_KEY: key.key,
            SRS_GENIE_ENDPOINT: liveBase
          }
        }
      }
    };

    const windsurfConfig = {
      mcpServers: {
        'srs-genie': {
          command: 'npx',
          args: ['-y', 'srs-genie-mcp@latest'],
          env: {
            SRS_GENIE_API_KEY: key.key,
            SRS_GENIE_ENDPOINT: liveBase
          }
        }
      }
    };

    return {
      cursorJson: JSON.stringify(cursorConfig, null, 2),
      claudeJson: JSON.stringify(claudeConfig, null, 2),
      windsurfJson: JSON.stringify(windsurfConfig, null, 2),
      cliCommand: `npx -y srs-genie-mcp@latest --key ${key.key} --endpoint ${liveBase}`,
      endpointUrl: liveBase
    };
  }

  // Fallback: local file stdio execution for local machine testing
  const normalizedRoot = repoPath.replace(/\\/g, '/');
  const cursorConfig = {
    mcpServers: {
      'srs-genie-specs': {
        command: 'node',
        args: [serverPath, `--root=${normalizedRoot}`],
        env: {
          SRS_GENIE_API_KEY: key.key,
          SRS_PROJECT_ID: key.projectId,
          SRS_PROJECT_ROOT: normalizedRoot
        }
      }
    }
  };

  const claudeConfig = {
    mcpServers: {
      'srs-genie': {
        command: 'node',
        args: [serverPath, `--root=${normalizedRoot}`],
        env: {
          SRS_GENIE_API_KEY: key.key,
          SRS_PROJECT_ROOT: normalizedRoot
        }
      }
    }
  };

  const windsurfConfig = {
    mcpServers: {
      'srs-genie': {
        command: 'node',
        args: [serverPath, `--root=${normalizedRoot}`],
        env: {
          SRS_GENIE_API_KEY: key.key,
          SRS_PROJECT_ROOT: normalizedRoot
        }
      }
    }
  };

  return {
    cursorJson: JSON.stringify(cursorConfig, null, 2),
    claudeJson: JSON.stringify(claudeConfig, null, 2),
    windsurfJson: JSON.stringify(windsurfConfig, null, 2),
    cliCommand: `node ${serverPath} --key=${key.key} --root=${normalizedRoot}`,
    endpointUrl: serverPath
  };
}
