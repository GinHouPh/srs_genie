export interface ProjectSyncAdapter {
  fetchProjectsWithStatus(): Promise<{ ok: boolean; projects: any[] }>;
  saveProject(payload: any): Promise<any>;
  deleteProject(id: string): Promise<any>;
  logAudit(event: Record<string, any>): void;
}

const localProjectSyncAdapter: ProjectSyncAdapter = {
  async fetchProjectsWithStatus() {
    return { ok: false, projects: [] };
  },
  async saveProject(_payload: any) {
    return null;
  },
  async deleteProject(_id: string) {
    return null;
  },
  logAudit(_event: Record<string, any>) {
    // No-op in local OSS mode
  }
};

let activeSyncAdapter: ProjectSyncAdapter = localProjectSyncAdapter;

export function registerProjectSyncAdapter(adapter: ProjectSyncAdapter): void {
  activeSyncAdapter = adapter;
}

export const projectSyncService: ProjectSyncAdapter = {
  fetchProjectsWithStatus: () => activeSyncAdapter.fetchProjectsWithStatus(),
  saveProject: (payload: any) => activeSyncAdapter.saveProject(payload),
  deleteProject: (id: string) => activeSyncAdapter.deleteProject(id),
  logAudit: (event: Record<string, any>) => activeSyncAdapter.logAudit(event)
};
