import React, { useState, useEffect } from 'react';
import { X, Key, Cpu, Check, Trash2, Plus, Sparkles } from 'lucide-react';
import { AIModelProvider, AIProviderType } from '../types';
import { localAiConfigStore } from '../services/aiConfigService';

interface OssAiSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PROVIDER_PRESETS: Record<
  AIProviderType,
  { label: string; defaultModel: string; defaultBaseUrl?: string; placeholderKey: string }
> = {
  google: {
    label: 'Google Gemini',
    defaultModel: 'gemini-2.5-flash',
    placeholderKey: 'AIzaSy...'
  },
  openai: {
    label: 'OpenAI',
    defaultModel: 'gpt-4o',
    defaultBaseUrl: 'https://api.openai.com/v1',
    placeholderKey: 'sk-...'
  },
  anthropic: {
    label: 'Anthropic Claude',
    defaultModel: 'claude-3-7-sonnet-20250219',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    placeholderKey: 'sk-ant-...'
  },
  deepseek: {
    label: 'DeepSeek',
    defaultModel: 'deepseek-chat',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    placeholderKey: 'sk-...'
  },
  groq: {
    label: 'Groq',
    defaultModel: 'llama-3.3-70b-versatile',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    placeholderKey: 'gsk_...'
  },
  ollama: {
    label: 'Ollama (Local)',
    defaultModel: 'llama3.1',
    defaultBaseUrl: 'http://localhost:11434/v1',
    placeholderKey: 'ollama (optional)'
  },
  custom: {
    label: 'Custom OpenAI-Compatible',
    defaultModel: 'gpt-4o-mini',
    defaultBaseUrl: 'https://api.example.com/v1',
    placeholderKey: 'sk-...'
  }
};

export const OssAiSettingsModal: React.FC<OssAiSettingsModalProps> = ({ isOpen, onClose }) => {
  const [providers, setProviders] = useState<AIModelProvider[]>(() => localAiConfigStore.getAiProviders());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [providerType, setProviderType] = useState<AIProviderType>('google');
  const [name, setName] = useState('Google Gemini');
  const [apiKey, setApiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [modelId, setModelId] = useState('gemini-2.5-flash');
  const [isDefault, setIsDefault] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    return localAiConfigStore.subscribe(() => {
      setProviders(localAiConfigStore.getAiProviders());
    });
  }, []);

  if (!isOpen) return null;

  const handleSelectPreset = (type: AIProviderType) => {
    const preset = PROVIDER_PRESETS[type];
    setProviderType(type);
    setName(preset.label);
    setModelId(preset.defaultModel);
    setBaseUrl(preset.defaultBaseUrl || '');
  };

  const handleEditProvider = (prov: AIModelProvider) => {
    setEditingId(prov.id);
    setProviderType(prov.type);
    setName(prov.name);
    setApiKey(prov.apiKey || '');
    setBaseUrl(prov.baseUrl || '');
    setModelId(prov.models?.[0]?.id || PROVIDER_PRESETS[prov.type]?.defaultModel || '');
    setIsDefault(prov.isDefault);
  };

  const handleResetForm = () => {
    setEditingId(null);
    handleSelectPreset('google');
    setApiKey('');
    setIsDefault(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !modelId.trim()) return;
    localAiConfigStore.upsertProvider({
      id: editingId || undefined,
      name,
      type: providerType,
      apiKey,
      baseUrl,
      modelId,
      isDefault
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
    handleResetForm();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="agape-card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-muted hover:text-white border border-transparent hover:border-line transition-colors"
          aria-label="Close AI Settings"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="eyebrow mb-1">BYOK Configuration // Local Browser Storage</div>
        <h2 className="font-display text-xl sm:text-2xl font-semibold text-white uppercase tracking-[0.06em] flex items-center gap-2 mb-2">
          <Cpu className="w-5 h-5 text-accent" />
          AI Provider Settings
        </h2>
        <p className="font-body text-xs text-muted mb-6">
          Configure your own API keys for free, unlimited SRS &amp; <code>.specs</code> generation. Keys are stored locally in your browser (or via <code>GEMINI_API_KEY</code> in <code>.env.local</code>).
        </p>

        {/* Configured Providers List */}
        <div className="space-y-2 mb-6">
          <div className="font-display text-[11px] uppercase tracking-[0.14em] text-muted">
            Configured Providers
          </div>
          {providers.map(prov => (
            <div
              key={prov.id}
              className="flex items-center justify-between gap-3 p-3 bg-surface border border-line"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-semibold text-white uppercase tracking-wider truncate">
                    {prov.name}
                  </span>
                  {prov.isDefault && (
                    <span className="badge--on text-[10px]">Default</span>
                  )}
                  <span className="font-mono text-[10px] text-muted">
                    {prov.models?.[0]?.id || 'no-model'}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-muted mt-0.5">
                  {prov.apiKey ? `Key: ••••••••${prov.apiKey.slice(-4)}` : 'Key: Using .env / Not set (deterministic fallback active)'}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleEditProvider(prov)}
                  className="btn btn-sm btn--ghost text-[11px] px-2.5 py-1"
                >
                  Edit
                </button>
                {providers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => localAiConfigStore.deleteProvider(prov.id)}
                    className="p-1.5 text-muted hover:text-red-400 border border-line hover:border-red-400/50 transition-colors"
                    title="Delete Provider"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Add / Edit Provider Form */}
        <form onSubmit={handleSave} className="space-y-4 border-t border-line pt-5">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs uppercase tracking-[0.14em] text-white font-semibold flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-accent" />
              {editingId ? 'Update AI Provider' : 'Add / Configure Provider'}
            </span>
            {editingId && (
              <button
                type="button"
                onClick={handleResetForm}
                className="font-display text-[11px] uppercase tracking-wider text-muted hover:text-white"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-muted mb-1.5">
                Provider Type
              </label>
              <select
                value={providerType}
                onChange={e => handleSelectPreset(e.target.value as AIProviderType)}
                className="w-full bg-surface border border-line px-3 py-2 text-xs text-white focus:border-accent focus:outline-none"
              >
                {Object.entries(PROVIDER_PRESETS).map(([key, val]) => (
                  <option key={key} value={key}>
                    {val.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-muted mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full bg-surface border border-line px-3 py-2 text-xs text-white focus:border-accent focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-muted mb-1.5">
                Model ID
              </label>
              <input
                type="text"
                value={modelId}
                onChange={e => setModelId(e.target.value)}
                placeholder="e.g. gemini-2.5-flash"
                className="w-full bg-surface border border-line px-3 py-2 text-xs font-mono text-white focus:border-accent focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-muted mb-1.5 flex items-center gap-1">
                <Key className="w-3 h-3 text-accent" />
                API Key
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder={PROVIDER_PRESETS[providerType].placeholderKey}
                className="w-full bg-surface border border-line px-3 py-2 text-xs font-mono text-white focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {providerType !== 'google' && (
            <div>
              <label className="block font-display text-[11px] uppercase tracking-[0.12em] text-muted mb-1.5">
                Base URL
              </label>
              <input
                type="url"
                value={baseUrl}
                onChange={e => setBaseUrl(e.target.value)}
                placeholder="https://api.openai.com/v1"
                className="w-full bg-surface border border-line px-3 py-2 text-xs font-mono text-white focus:border-accent focus:outline-none"
              />
            </div>
          )}

          <label className="flex items-center gap-2 text-xs text-body cursor-pointer">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={e => setIsDefault(e.target.checked)}
              className="accent-accent"
            />
            Set as default active provider
          </label>

          <div className="flex items-center justify-between pt-2">
            <div className="text-[11px] text-muted flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              No key? SRS Genie still works offline with deterministic templates.
            </div>
            <button type="submit" className="btn btn-sm btn--accent flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              {savedNotice ? 'Saved!' : editingId ? 'Update Provider' : 'Save Provider'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
