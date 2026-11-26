import { McpApiKey, McpSessionLog, User } from '../types';

export interface McpStoreAdapter {
  getMcpKeys(user?: User): McpApiKey[];
  createMcpKey(
    name: string,
    projectId: string,
    projectName: string,
    agentType: McpApiKey['agentType'],
    tenantId?: string
  ): McpApiKey;
  deleteMcpKeysForProject(projectId: string, projectName?: string): number;
  addSessionLog(log: Omit<McpSessionLog, 'id' | 'timestamp'>): void;
}

const OSS_MCP_KEYS_STORAGE = 'srs_genie_oss_mcp_keys';
const OSS_MCP_LOGS_STORAGE = 'srs_genie_oss_mcp_logs';

class LocalMcpStore implements McpStoreAdapter {
  private keys: McpApiKey[] = [];
  private logs: McpSessionLog[] = [];

  constructor() {
    this.load();
  }

  private load() {
    try {
      if (typeof localStorage !== 'undefined') {
        const rawKeys = localStorage.getItem(OSS_MCP_KEYS_STORAGE);
        if (rawKeys) {
          const parsed = JSON.parse(rawKeys);
          if (Array.isArray(parsed)) this.keys = parsed;
        }
        const rawLogs = localStorage.getItem(OSS_MCP_LOGS_STORAGE);
        if (rawLogs) {
          const parsed = JSON.parse(rawLogs);
          if (Array.isArray(parsed)) this.logs = parsed;
        }
      }
    } catch {
      // Ignore storage parse errors
    }
  }

  private save() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(OSS_MCP_KEYS_STORAGE, JSON.stringify(this.keys));
        localStorage.setItem(OSS_MCP_LOGS_STORAGE, JSON.stringify(this.logs));
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  getMcpKeys(_user?: User): McpApiKey[] {
    return [...this.keys];
  }

  createMcpKey(
    name: string,
    projectId: string,
    projectName: string,
    agentType: McpApiKey['agentType'],
    tenantId?: string
  ): McpApiKey {
    const randPart = Array.from(crypto.getRandomValues(new Uint8Array(10)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    const newKey: McpApiKey = {
      id: `mcp_k_${Date.now()}`,
      tenantId: tenantId || 'local',
      name: name.trim(),
      key: `srs_live_${randPart}`,
      projectId,
      projectName,
      createdAt: new Date().toISOString().split('T')[0],
      lastUsedAt: 'Never',
      agentType,
      status: 'active'
    };
    this.keys = [newKey, ...this.keys];
    this.save();
    return newKey;
  }

  deleteMcpKeysForProject(projectId: string, projectName?: string): number {
    const initial = this.keys.length;
    this.keys = this.keys.filter(k => {
      const matchId = k.projectId && k.projectId === projectId;
      const matchName =
        projectName &&
        k.projectName &&
        k.projectName.trim().toLowerCase() === projectName.trim().toLowerCase();
      return !matchId && !matchName;
    });
    if (this.keys.length < initial) {
      this.save();
    }
    return initial - this.keys.length;
  }

  addSessionLog(log: Omit<McpSessionLog, 'id' | 'timestamp'>): void {
    const newLog: McpSessionLog = {
      ...log,
      id: `log_${Date.now()}`,
      timestamp: new Date().toTimeString().split(' ')[0]
    };
    this.logs = [newLog, ...this.logs.slice(0, 49)];
    this.save();
  }
}

export const localMcpStore = new LocalMcpStore();

let activeMcpAdapter: McpStoreAdapter = localMcpStore;

export function registerMcpStoreAdapter(adapter: McpStoreAdapter): void {
  activeMcpAdapter = adapter;
}

export const mcpStoreService: McpStoreAdapter = {
  getMcpKeys: (user?: User) => activeMcpAdapter.getMcpKeys(user),
  createMcpKey: (name, projectId, projectName, agentType, tenantId) =>
    activeMcpAdapter.createMcpKey(name, projectId, projectName, agentType, tenantId),
  deleteMcpKeysForProject: (projectId, projectName) =>
    activeMcpAdapter.deleteMcpKeysForProject(projectId, projectName),
  addSessionLog: (log) => activeMcpAdapter.addSessionLog(log)
};
