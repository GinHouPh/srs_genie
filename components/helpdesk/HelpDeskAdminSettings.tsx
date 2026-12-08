import React, { useState } from 'react';
import {
  Clock,
  Users,
  GitBranch,
  Zap,
  Webhook,
  Plus,
  Trash2,
  Check,
} from 'lucide-react';
import { User } from '../../types';
import { AgentAvailability, AssignmentStrategy } from '../../types/helpdesk';
import { helpdeskStore } from '../../services/helpdesk/helpdeskStore';

interface HelpDeskAdminSettingsProps {
  user: User;
  onRefresh: () => void;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const HelpDeskAdminSettings: React.FC<HelpDeskAdminSettingsProps> = ({ user, onRefresh }) => {
  const isAdmin = user.role === 'admin';
  const state = helpdeskStore.getState();

  const [subTab, setSubTab] = useState<'sla' | 'teams' | 'rules' | 'replies' | 'webhooks'>('sla');
  const [teamName, setTeamName] = useState('');
  const [ruleName, setRuleName] = useState('');
  const [ruleStrategy, setRuleStrategy] = useState<AssignmentStrategy>('RoundRobin');
  const [srTitle, setSrTitle] = useState('');
  const [srBody, setSrBody] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const flashSaved = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2500);
    onRefresh();
  };

  const activeSla = state.slas[0];

  const handleToggleDay = (dayOfWeek: number) => {
    if (!isAdmin || !activeSla) return;
    helpdeskStore.updateAdminConfig((s) => {
      const sla = s.slas[0];
      const d = sla.workingDays.find((x) => x.dayOfWeek === dayOfWeek);
      if (d) d.enabled = !d.enabled;
    }, user);
    flashSaved('Working hours updated.');
  };

  const handleUpdatePriorityTarget = (priorityId: string, field: 'responseMinutes' | 'resolutionMinutes', val: number) => {
    if (!isAdmin || !activeSla) return;
    helpdeskStore.updateAdminConfig((s) => {
      const t = s.slas[0].priorityTargets.find((x) => x.priorityId === priorityId);
      if (t) t[field] = Math.max(5, val);
    }, user);
    flashSaved('SLA target updated.');
  };

  const handleAgentAvailability = (userId: string, availability: AgentAvailability) => {
    helpdeskStore.updateAdminConfig((s) => {
      const a = s.agents.find((x) => x.userId === userId);
      if (a) a.availability = availability;
    }, user);
    flashSaved('Agent availability updated.');
  };

  const handleAddTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || !isAdmin) return;
    helpdeskStore.updateAdminConfig((s) => {
      s.teams.push({
        id: `team-${Date.now()}`,
        name: teamName.trim(),
        agentIds: s.agents.map((a) => a.userId),
      });
    }, user);
    setTeamName('');
    flashSaved('Support team added.');
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim() || !isAdmin) return;
    helpdeskStore.updateAdminConfig((s) => {
      s.assignmentRules.push({
        id: `rule-${Date.now()}`,
        name: ruleName.trim(),
        enabled: true,
        priority: s.assignmentRules.length + 1,
        strategy: ruleStrategy,
        matchPriorityIds: [],
        matchTypeIds: [],
        agentIds: s.agents.map((a) => a.userId),
      });
    }, user);
    setRuleName('');
    flashSaved('Assignment rule added.');
  };

  const handleAddSavedReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!srTitle.trim() || !srBody.trim()) return;
    helpdeskStore.saveSavedReply(
      { title: srTitle.trim(), body: srBody.trim(), scope: 'Team', teamId: state.teams[0]?.id },
      user
    );
    setSrTitle('');
    setSrBody('');
    flashSaved('Saved reply added.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'sla', label: 'SLAs & Working Hours', icon: Clock },
            { id: 'teams', label: 'Teams & Agents', icon: Users },
            { id: 'rules', label: 'Assignment Rules', icon: GitBranch },
            { id: 'replies', label: 'Saved Replies', icon: Zap },
            { id: 'webhooks', label: 'Email & Call Webhooks', icon: Webhook },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as any)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-display uppercase tracking-wider border ${
                subTab === t.id
                  ? 'bg-accent text-white border-accent'
                  : 'bg-surface text-muted border-line hover:text-white'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        {savedNotice && (
          <span className="flex items-center gap-1 text-xs text-emerald-400 font-mono">
            <Check className="w-3.5 h-3.5" />
            {savedNotice}
          </span>
        )}
      </div>

      {subTab === 'sla' && activeSla && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface border border-line p-5 space-y-3">
            <h3 className="font-display text-xs uppercase text-white">Working Days & Breaks ({activeSla.name})</h3>
            <div className="space-y-2">
              {activeSla.workingDays.map((d) => (
                <div key={d.dayOfWeek} className="flex items-center justify-between bg-box border border-line px-3 py-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer text-white">
                    <input
                      type="checkbox"
                      checked={d.enabled}
                      disabled={!isAdmin}
                      onChange={() => handleToggleDay(d.dayOfWeek)}
                    />
                    {DAY_NAMES[d.dayOfWeek]}
                  </label>
                  <span className="font-mono text-muted">
                    {d.enabled ? `${d.startTime}–${d.endTime}${d.breakStart ? ` (Break ${d.breakStart}–${d.breakEnd})` : ''}` : 'Off'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-line p-5 space-y-3">
            <h3 className="font-display text-xs uppercase text-white">Priority SLA Targets (Minutes)</h3>
            <div className="space-y-3">
              {activeSla.priorityTargets.map((pt) => {
                const pri = state.priorities.find((p) => p.id === pt.priorityId);
                return (
                  <div key={pt.priorityId} className="bg-box border border-line p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">{pri?.name || pt.priorityId}</span>
                    <div className="flex items-center gap-3">
                      <label className="text-muted">
                        Response:
                        <input
                          type="number"
                          disabled={!isAdmin}
                          value={pt.responseMinutes}
                          onChange={(e) => handleUpdatePriorityTarget(pt.priorityId, 'responseMinutes', Number(e.target.value))}
                          className="ml-1.5 w-16 bg-surface border border-line px-2 py-1 text-white font-mono"
                        />
                      </label>
                      <label className="text-muted">
                        Resolve:
                        <input
                          type="number"
                          disabled={!isAdmin}
                          value={pt.resolutionMinutes}
                          onChange={(e) => handleUpdatePriorityTarget(pt.priorityId, 'resolutionMinutes', Number(e.target.value))}
                          className="ml-1.5 w-16 bg-surface border border-line px-2 py-1 text-white font-mono"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'teams' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-surface border border-line p-5 space-y-3">
            <h3 className="font-display text-xs uppercase text-white">Agents & Availability</h3>
            {state.agents.map((a) => (
              <div key={a.userId} className="flex items-center justify-between bg-box border border-line px-3 py-2 text-xs">
                <div>
                  <div className="text-white font-semibold">{a.name}</div>
                  <div className="text-muted">{a.email}</div>
                </div>
                <select
                  value={a.availability}
                  onChange={(e) => handleAgentAvailability(a.userId, e.target.value as AgentAvailability)}
                  className="bg-surface border border-line px-2.5 py-1 text-xs text-white"
                >
                  <option value="Available">Available</option>
                  <option value="Busy">Busy</option>
                  <option value="Offline">Offline</option>
                </select>
              </div>
            ))}
          </div>

          <div className="bg-surface border border-line p-5 space-y-3">
            <h3 className="font-display text-xs uppercase text-white">Support Teams</h3>
            {isAdmin && (
              <form onSubmit={handleAddTeam} className="flex gap-2">
                <input value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="New team name..." className="flex-1 bg-box border border-line px-3 py-1.5 text-xs text-white" />
                <button type="submit" className="px-3 py-1.5 bg-accent text-white text-xs uppercase">Add</button>
              </form>
            )}
            <div className="space-y-2">
              {state.teams.map((t) => (
                <div key={t.id} className="bg-box border border-line px-3 py-2 text-xs flex justify-between">
                  <span className="text-white font-semibold">{t.name}</span>
                  <span className="text-muted font-mono">{t.agentIds.length} agents</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'rules' && (
        <div className="bg-surface border border-line p-5 space-y-4">
          <h3 className="font-display text-xs uppercase text-white">Auto-Assignment Rules</h3>
          {isAdmin && (
            <form onSubmit={handleAddRule} className="flex flex-wrap gap-2">
              <input value={ruleName} onChange={(e) => setRuleName(e.target.value)} placeholder="Rule name..." className="flex-1 bg-box border border-line px-3 py-1.5 text-xs text-white" />
              <select value={ruleStrategy} onChange={(e) => setRuleStrategy(e.target.value as AssignmentStrategy)} className="bg-box border border-line px-3 py-1.5 text-xs text-white">
                <option value="RoundRobin">Round Robin</option>
                <option value="LoadBalance">Load Balance</option>
              </select>
              <button type="submit" className="flex items-center gap-1 px-3 py-1.5 bg-accent text-white text-xs uppercase">
                <Plus className="w-3.5 h-3.5" /> Add Rule
              </button>
            </form>
          )}
          <div className="space-y-2">
            {state.assignmentRules.map((r) => (
              <div key={r.id} className="bg-box border border-line px-3 py-2.5 text-xs flex items-center justify-between">
                <div>
                  <strong className="text-white">{r.name}</strong>
                  <span className="ml-2 font-mono text-accent">{r.strategy}</span>
                </div>
                <span className="font-mono text-muted">Priority #{r.priority} · {r.enabled ? 'Enabled' : 'Disabled'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'replies' && (
        <div className="bg-surface border border-line p-5 space-y-4">
          <h3 className="font-display text-xs uppercase text-white">Saved Replies</h3>
          <form onSubmit={handleAddSavedReply} className="space-y-2">
            <input value={srTitle} onChange={(e) => setSrTitle(e.target.value)} placeholder="Reply title..." className="w-full bg-box border border-line px-3 py-1.5 text-xs text-white" />
            <textarea value={srBody} onChange={(e) => setSrBody(e.target.value)} rows={3} placeholder="Body (supports {{customer_name}}, {{ticket_id}})..." className="w-full bg-box border border-line px-3 py-1.5 text-xs text-white" />
            <button type="submit" className="px-4 py-1.5 bg-accent text-white text-xs uppercase">Add Saved Reply</button>
          </form>
          <div className="space-y-2">
            {state.savedReplies.map((sr) => (
              <div key={sr.id} className="bg-box border border-line p-3 text-xs flex items-start justify-between gap-3">
                <div>
                  <strong className="text-white">{sr.title}</strong>
                  <p className="text-muted mt-1">{sr.body}</p>
                </div>
                <button
                  onClick={() => {
                    helpdeskStore.deleteSavedReply(sr.id, user);
                    flashSaved('Saved reply removed.');
                  }}
                  className="text-muted hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'webhooks' && (
        <div className="bg-surface border border-line p-5 space-y-4 text-xs">
          <h3 className="font-display text-xs uppercase text-white">Email & Call-Log Integration Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-box border border-line p-4 space-y-2">
              <div className="font-semibold text-white">Inbound Email Webhook</div>
              <code className="block text-accent break-all">POST /api/helpdesk/email-webhook</code>
              <div className="text-muted">Header: <code>X-HelpDesk-Secret: {state.settings.inboundWebhookSecret}</code></div>
            </div>
            <div className="bg-box border border-line p-4 space-y-2">
              <div className="font-semibold text-white">Telephony / Call-Log Webhook</div>
              <code className="block text-accent break-all">POST /api/helpdesk/call-logs</code>
              <div className="text-muted">Header: <code>X-HelpDesk-Secret: {state.settings.callWebhookSecret}</code></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
