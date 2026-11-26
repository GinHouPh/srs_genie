import { AIModelDefinition, AIModelProvider, AIProviderType } from '../types';

export type AvailableAIModel = AIModelDefinition & {
  providerName: string;
  providerType: string;
  isProviderActive: boolean;
};

export interface AIConfigAdapter {
  getAiProviders(): AIModelProvider[];
  getAvailableModels(): AvailableAIModel[];
  getDefaultModel(): string;
  getDefaultModelDefinition(): AvailableAIModel | null;
  recordSpecGeneration(tokens?: number): void;
  subscribe?(listener: () => void): () => void;
}

const OSS_PROVIDERS_STORAGE_KEY = 'srs_genie_oss_ai_providers';

function getEnvGeminiKey(): string {
  try {
    return (typeof process !== 'undefined' && process.env && (process.env.GEMINI_API_KEY || process.env.API_KEY)) || '';
  } catch {
    return '';
  }
}

function buildDefaultOssProviders(): AIModelProvider[] {
  const now = new Date().toISOString().split('T')[0];
  const envKey = getEnvGeminiKey();
  return [
    {
      id: 'prov_oss_google_default',
      name: 'Google Gemini',
      type: 'google',
      apiKey: envKey,
      isActive: true,
      isDefault: true,
      isFavourite: true,
      createdAt: now,
      updatedAt: now,
      models: [
        {
          id: 'gemini-2.5-flash',
          name: 'Gemini 2.5 Flash',
          providerId: 'prov_oss_google_default',
          providerName: 'Google Gemini',
          contextWindow: '1M Tokens',
          speed: 'Ultra Fast',
          recommendedFor: 'Fast multi-tier SRS & .specs synthesis',
          isEnabled: true,
          isDefault: true,
          isFavourite: true
        },
        {
          id: 'gemini-2.5-pro',
          name: 'Gemini 2.5 Pro',
          providerId: 'prov_oss_google_default',
          providerName: 'Google Gemini',
          contextWindow: '2M Tokens',
          speed: 'Reasoning Deep',
          recommendedFor: 'Complex enterprise architecture & system design',
          isEnabled: true,
          isDefault: false
        }
      ]
    }
  ];
}

class LocalAIConfigStore implements AIConfigAdapter {
  private providers: AIModelProvider[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(OSS_PROVIDERS_STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.providers = parsed;
          return;
        }
      }
    } catch {
      // Fallback to default seed
    }
    this.providers = buildDefaultOssProviders();
  }

  private saveToStorage() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(OSS_PROVIDERS_STORAGE_KEY, JSON.stringify(this.providers));
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  private notify() {
    this.listeners.forEach(fn => {
      try {
        fn();
      } catch {
        // Ignore listener errors
      }
    });
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getAiProviders(): AIModelProvider[] {
    return [...this.providers];
  }

  getAvailableModels(): AvailableAIModel[] {
    const modelsList: AvailableAIModel[] = [];
    for (const prov of this.providers) {
      if (!prov.isActive) continue;
      for (const m of prov.models || []) {
        if (m.isEnabled) {
          modelsList.push({
            ...m,
            providerId: prov.id,
            providerName: prov.name,
            providerType: prov.type,
            isProviderActive: prov.isActive
          });
        }
      }
    }
    return modelsList;
  }

  getDefaultModel(): string {
    const defProv = this.providers.find(p => p.isDefault && p.isActive) || this.providers.find(p => p.isActive);
    if (defProv && Array.isArray(defProv.models)) {
      const defModel = defProv.models.find(m => m.isDefault && m.isEnabled) || defProv.models.find(m => m.isEnabled);
      if (defModel) return defModel.id;
    }
    const anyModel = this.providers.flatMap(p => p.models || []).find(m => m.isEnabled);
    return anyModel ? anyModel.id : 'gemini-2.5-flash';
  }

  getDefaultModelDefinition(): AvailableAIModel | null {
    const available = this.getAvailableModels();
    const defId = this.getDefaultModel();
    return available.find(m => m.id === defId) || available[0] || null;
  }

  recordSpecGeneration(_tokens: number = 32000): void {
    // Local OSS build does not send telemetry
  }

  saveProviders(next: AIModelProvider[]): void {
    this.providers = next;
    this.saveToStorage();
    this.notify();
  }

  upsertProvider(input: {
    id?: string;
    name: string;
    type: AIProviderType;
    apiKey: string;
    baseUrl?: string;
    modelId: string;
    modelName?: string;
    isDefault?: boolean;
  }): AIModelProvider {
    const now = new Date().toISOString().split('T')[0];
    const provId = input.id || `prov_oss_${Date.now()}`;
    const existingIdx = this.providers.findIndex(p => p.id === provId);

    if (input.isDefault) {
      this.providers = this.providers.map(p => ({ ...p, isDefault: false }));
    }

    const modelDef: AIModelDefinition = {
      id: input.modelId.trim(),
      name: (input.modelName || input.modelId).trim(),
      providerId: provId,
      providerName: input.name.trim(),
      contextWindow: '128K+ Tokens',
      speed: 'Balanced',
      recommendedFor: 'General SRS & .specs generation',
      isEnabled: true,
      isDefault: true
    };

    const nextProv: AIModelProvider = {
      id: provId,
      name: input.name.trim(),
      type: input.type,
      apiKey: input.apiKey.trim(),
      baseUrl: input.baseUrl?.trim() || undefined,
      isActive: true,
      isDefault: Boolean(input.isDefault ?? this.providers.length === 0),
      createdAt: existingIdx >= 0 ? this.providers[existingIdx].createdAt : now,
      updatedAt: now,
      models:
        existingIdx >= 0 && this.providers[existingIdx].models?.length
          ? this.providers[existingIdx].models.map((m, idx) => (idx === 0 ? { ...m, id: modelDef.id, name: modelDef.name } : m))
          : [modelDef]
    };

    if (existingIdx >= 0) {
      this.providers = this.providers.map((p, idx) => (idx === existingIdx ? nextProv : p));
    } else {
      this.providers = [...this.providers, nextProv];
    }

    this.saveToStorage();
    this.notify();
    return nextProv;
  }

  deleteProvider(id: string): void {
    const remaining = this.providers.filter(p => p.id !== id);
    this.providers = remaining.length > 0 ? remaining : buildDefaultOssProviders();
    if (!this.providers.some(p => p.isDefault)) {
      this.providers[0] = { ...this.providers[0], isDefault: true };
    }
    this.saveToStorage();
    this.notify();
  }
}

export const localAiConfigStore = new LocalAIConfigStore();

let activeAdapter: AIConfigAdapter = localAiConfigStore;

export function registerAiConfigAdapter(adapter: AIConfigAdapter): void {
  activeAdapter = adapter;
}

export const aiConfigService: AIConfigAdapter = {
  getAiProviders: () => activeAdapter.getAiProviders(),
  getAvailableModels: () => activeAdapter.getAvailableModels(),
  getDefaultModel: () => activeAdapter.getDefaultModel(),
  getDefaultModelDefinition: () => activeAdapter.getDefaultModelDefinition(),
  recordSpecGeneration: (tokens?: number) => activeAdapter.recordSpecGeneration(tokens),
  subscribe: (listener: () => void) => (activeAdapter.subscribe ? activeAdapter.subscribe(listener) : () => {})
};
