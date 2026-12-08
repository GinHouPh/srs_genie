import React, { useState } from 'react';
import {
  Search,
  LayoutList,
  Columns,
  Plus,
  Bookmark,
  GitMerge,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import { User } from '../../types';
import { helpdeskStore } from '../../services/helpdesk/helpdeskStore';
import { CustomView } from '../../types/helpdesk';
import { NewTicketModal } from './NewTicketModal';
import { TicketDetailView } from './TicketDetailView';

interface AgentDeskViewProps {
  user: User;
  selectedTicketId: string | null;
  onSelectTicket: (id: string | null) => void;
  onRefresh: () => void;
}

export const AgentDeskView: React.FC<AgentDeskViewProps> = ({
  user,
  selectedTicketId,
  onSelectTicket,
  onRefresh,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [search, setSearch] = useState('');
  const [statusId, setStatusId] = useState('');
  const [priorityId, setPriorityId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [slaBreachedOnly, setSlaBreachedOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showSaveView, setShowSaveView] = useState(false);
  const [newViewName, setNewViewName] = useState('');
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const state = helpdeskStore.getState();
  const tickets = helpdeskStore.listTickets(user);

  if (selectedTicketId) {
    return (
      <TicketDetailView
        ticketId={selectedTicketId}
        user={user}
        onBack={() => onSelectTicket(null)}
        onUpdated={onRefresh}
      />
    );
  }

  const nowMs = Date.now();
  const filtered = tickets.filter((t) => {
    if (statusId && t.statusId !== statusId) return false;
    if (priorityId && t.priorityId !== priorityId) return false;
    if (assigneeId === '__unassigned__' && t.assignedToUserId) return false;
    if (assigneeId && assigneeId !== '__unassigned__' && t.assignedToUserId !== assigneeId) return false;
    if (slaBreachedOnly) {
      const breached = t.resolutionBy && t.statusCategory !== 'Resolved' && new Date(t.resolutionBy).getTime() < nowMs;
      if (!breached) return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        t.ticketNumber.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.raisedByName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkStatus = (newStatusId: string) => {
    if (!newStatusId || selectedIds.length === 0) return;
    helpdeskStore.bulkUpdateTickets(selectedIds, { statusId: newStatusId }, user);
    setSelectedIds([]);
    onRefresh();
  };

  const handleBulkAssign = (newAgentId: string) => {
    if (selectedIds.length === 0) return;
    helpdeskStore.bulkUpdateTickets(selectedIds, { assignedToUserId: newAgentId || undefined }, user);
    setSelectedIds([]);
    onRefresh();
  };

  const handleSaveView = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newViewName.trim()) return;
    helpdeskStore.saveCustomView(
      {
        name: newViewName.trim(),
        ownerUserId: user.id,
        filters: { statusId, priorityId, assignedToUserId: assigneeId, slaBreachedOnly, search },
        sortBy: 'updated_desc',
      },
      user
    );
    setNewViewName('');
    setShowSaveView(false);
    onRefresh();
  };

  const applyView = (view: CustomView) => {
    setStatusId(view.filters.statusId || '');
    setPriorityId(view.filters.priorityId || '');
    setAssigneeId(view.filters.assignedToUserId || '');
    setSlaBreachedOnly(Boolean(view.filters.slaBreachedOnly));
    setSearch(view.filters.search || '');
  };

  const handleMergeSelected = () => {
    setErrorMsg(null);
    if (selectedIds.length !== 2) {
      setErrorMsg('Select exactly 2 tickets to merge.');
      return;
    }
    const primary = mergeTargetId || selectedIds[0];
    const secondary = selectedIds.find((id) => id !== primary) || selectedIds[1];
    try {
      helpdeskStore.mergeTickets(primary, secondary, user);
      setSelectedIds([]);
      setShowMergeModal(false);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="space-y-4">
      {/* Custom Views Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-surface border border-line px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-mono uppercase text-muted">Views:</span>
          <button
            onClick={() => {
              setStatusId('');
              setPriorityId('');
              setAssigneeId('');
              setSlaBreachedOnly(false);
              setSearch('');
            }}
            className="px-2.5 py-1 text-xs bg-box border border-line text-white hover:border-accent"
          >
            All Tickets ({tickets.length})
          </button>
          <button
            onClick={() => setAssigneeId(user.id)}
            className="px-2.5 py-1 text-xs bg-box border border-line text-muted hover:text-white hover:border-accent"
          >
            My Queue
          </button>
          {state.customViews.map((v) => (
            <div key={v.id} className="flex items-center bg-box border border-line">
              <button
                onClick={() => applyView(v)}
                className="px-2.5 py-1 text-xs text-slate-200 hover:text-white"
              >
                {v.name}
              </button>
              <button
                onClick={() => {
                  helpdeskStore.deleteCustomView(v.id, user);
                  onRefresh();
                }}
                className="px-1.5 py-1 text-muted hover:text-red-400"
                title="Delete view"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={() => setShowSaveView(!showSaveView)}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs bg-box border border-line text-muted hover:text-white hover:border-accent"
        >
          <Bookmark className="w-3 h-3 text-accent" />
          Save View
        </button>
      </div>

      {showSaveView && (
        <form onSubmit={handleSaveView} className="flex items-center gap-2 bg-box border border-line p-3">
          <input
            type="text"
            value={newViewName}
            onChange={(e) => setNewViewName(e.target.value)}
            placeholder="Custom view name (e.g. Urgent Unassigned)..."
            className="flex-1 bg-surface border border-line px-3 py-1.5 text-xs text-white"
          />
          <button type="submit" className="px-3 py-1.5 bg-accent text-white text-xs uppercase">
            Save
          </button>
        </form>
      )}

      {/* Filter & Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-line p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search #, subject, client..."
              className="bg-box border border-line pl-8 pr-3 py-1.5 text-xs text-white w-52"
            />
          </div>

          <select
            value={statusId}
            onChange={(e) => setStatusId(e.target.value)}
            className="bg-box border border-line px-2.5 py-1.5 text-xs text-white"
          >
            <option value="">All Statuses</option>
            {state.statuses.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <select
            value={priorityId}
            onChange={(e) => setPriorityId(e.target.value)}
            className="bg-box border border-line px-2.5 py-1.5 text-xs text-white"
          >
            <option value="">All Priorities</option>
            {state.priorities.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <select
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value)}
            className="bg-box border border-line px-2.5 py-1.5 text-xs text-white"
          >
            <option value="">All Assignees</option>
            <option value="__unassigned__">Unassigned</option>
            {state.agents.map((a) => (
              <option key={a.userId} value={a.userId}>{a.name}</option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-xs text-muted cursor-pointer px-2">
            <input
              type="checkbox"
              checked={slaBreachedOnly}
              onChange={(e) => setSlaBreachedOnly(e.target.checked)}
            />
            SLA Breached
          </label>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex border border-line bg-box">
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 ${viewMode === 'list' ? 'bg-accent text-white' : 'text-muted'}`}
              title="List view"
            >
              <LayoutList className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 ${viewMode === 'kanban' ? 'bg-accent text-white' : 'text-muted'}`}
              title="Kanban view"
            >
              <Columns className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={() => setShowNewModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-white text-xs font-display uppercase tracking-wider"
          >
            <Plus className="w-3.5 h-3.5" />
            New Ticket
          </button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-accent/15 border border-accent/40 px-4 py-2.5 text-xs">
          <span className="text-white font-semibold">{selectedIds.length} ticket(s) selected</span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              defaultValue=""
              onChange={(e) => handleBulkStatus(e.target.value)}
              className="bg-box border border-line px-2.5 py-1 text-xs text-white"
            >
              <option value="">Bulk Set Status...</option>
              {state.statuses.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select
              defaultValue=""
              onChange={(e) => handleBulkAssign(e.target.value)}
              className="bg-box border border-line px-2.5 py-1 text-xs text-white"
            >
              <option value="">Bulk Assign...</option>
              {state.agents.map((a) => (
                <option key={a.userId} value={a.userId}>{a.name}</option>
              ))}
            </select>
            {selectedIds.length === 2 && (
              <button
                onClick={() => {
                  setMergeTargetId(selectedIds[0]);
                  setShowMergeModal(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1 bg-box border border-line text-white hover:border-accent"
              >
                <GitMerge className="w-3 h-3 text-accent" />
                Merge Selected
              </button>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-2 text-xs">
          {errorMsg}
        </div>
      )}

      {/* List or Kanban */}
      {viewMode === 'list' ? (
        <div className="bg-surface border border-line overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-box border-b border-line font-mono uppercase text-[10px] text-muted">
              <tr>
                <th className="p-3 w-8"></th>
                <th className="p-3">Ticket</th>
                <th className="p-3">Client</th>
                <th className="p-3">Status</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Assignee</th>
                <th className="p-3">SLA Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((t) => {
                const st = state.statuses.find((s) => s.id === t.statusId);
                const pri = state.priorities.find((p) => p.id === t.priorityId);
                const agent = state.agents.find((a) => a.userId === t.assignedToUserId);
                const breached =
                  t.resolutionBy && t.statusCategory !== 'Resolved' && new Date(t.resolutionBy).getTime() < nowMs;
                return (
                  <tr key={t.id} className="hover:bg-box/50">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(t.id)}
                        onChange={() => toggleSelect(t.id)}
                      />
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => onSelectTicket(t.id)}
                        className="text-left hover:text-accent"
                      >
                        <span className="font-mono text-accent font-bold mr-2">{t.ticketNumber}</span>
                        <span className="text-white font-medium">{t.subject}</span>
                      </button>
                    </td>
                    <td className="p-3 text-muted">{t.raisedByName}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 text-[10px] font-mono uppercase border" style={{ borderColor: st?.color, color: st?.color }}>
                        {st?.name}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 text-[10px] font-mono uppercase border" style={{ borderColor: pri?.color, color: pri?.color }}>
                        {pri?.name}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300">{agent?.name || 'Unassigned'}</td>
                    <td className="p-3 font-mono">
                      {breached ? (
                        <span className="text-red-400 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Breached
                        </span>
                      ) : t.resolutionBy ? (
                        <span className="text-muted">{new Date(t.resolutionBy).toLocaleDateString()}</span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted">
                    No tickets match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['Open', 'Paused', 'Resolved'] as const).map((cat) => {
            const colTickets = filtered.filter((t) => t.statusCategory === cat);
            return (
              <div key={cat} className="bg-surface border border-line p-3 space-y-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <span className="font-display text-xs uppercase tracking-wider text-white">{cat}</span>
                  <span className="font-mono text-xs text-accent">{colTickets.length}</span>
                </div>
                <div className="space-y-2">
                  {colTickets.map((t) => {
                    const pri = state.priorities.find((p) => p.id === t.priorityId);
                    return (
                      <button
                        key={t.id}
                        onClick={() => onSelectTicket(t.id)}
                        className="w-full text-left bg-box border border-line p-3 hover:border-accent space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] text-accent">{t.ticketNumber}</span>
                          <span className="text-[10px] font-mono" style={{ color: pri?.color }}>{pri?.name}</span>
                        </div>
                        <div className="text-xs font-medium text-white line-clamp-2">{t.subject}</div>
                        <div className="text-[11px] text-muted">{t.raisedByName}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showMergeModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-surface border border-line p-5 w-full max-w-md space-y-4">
            <h3 className="font-display text-sm uppercase text-white">Merge Duplicate Tickets</h3>
            <p className="text-xs text-muted">Choose which ticket remains the primary ticket:</p>
            <select
              value={mergeTargetId}
              onChange={(e) => setMergeTargetId(e.target.value)}
              className="w-full bg-box border border-line px-3 py-2 text-xs text-white"
            >
              {selectedIds.map((id) => {
                const t = tickets.find((x) => x.id === id);
                return (
                  <option key={id} value={id}>
                    {t?.ticketNumber} — {t?.subject}
                  </option>
                );
              })}
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowMergeModal(false)} className="px-3 py-1.5 bg-box border border-line text-xs text-muted">
                Cancel
              </button>
              <button onClick={handleMergeSelected} className="px-3 py-1.5 bg-accent text-white text-xs uppercase">
                Confirm Merge
              </button>
            </div>
          </div>
        </div>
      )}

      {showNewModal && (
        <NewTicketModal
          user={user}
          onClose={() => setShowNewModal(false)}
          onCreated={(id) => {
            setShowNewModal(false);
            onRefresh();
            onSelectTicket(id);
          }}
        />
      )}
    </div>
  );
};
