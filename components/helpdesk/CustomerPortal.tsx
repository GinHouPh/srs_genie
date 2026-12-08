import React, { useState } from 'react';
import { Plus, Search, Clock, Ticket as TicketIcon, AlertCircle } from 'lucide-react';
import { User } from '../../types';
import { helpdeskStore } from '../../services/helpdesk/helpdeskStore';
import { isWithinWorkingHours } from '../../services/helpdesk/slaCalculator';
import { NewTicketModal } from './NewTicketModal';
import { TicketDetailView } from './TicketDetailView';

interface CustomerPortalProps {
  user: User;
  selectedTicketId: string | null;
  onSelectTicket: (id: string | null) => void;
  onRefresh: () => void;
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({
  user,
  selectedTicketId,
  onSelectTicket,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Open' | 'Paused' | 'Resolved'>('ALL');
  const [showNewModal, setShowNewModal] = useState(false);

  const state = helpdeskStore.getState();
  const tickets = helpdeskStore.listTickets(user);

  const defaultSla = state.slas.find((s) => s.isDefault && s.enabled);
  const holidayList = defaultSla?.holidayListId
    ? state.holidayLists.find((h) => h.id === defaultSla.holidayListId)
    : undefined;
  const outsideHours = defaultSla ? !isWithinWorkingHours(new Date(), defaultSla, holidayList) : false;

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

  const filtered = tickets.filter((t) => {
    if (statusFilter !== 'ALL' && t.statusCategory !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        t.ticketNumber.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {outsideHours && (
        <div className="bg-amber-500/10 border border-amber-500/30 px-4 py-3 flex items-center gap-3 text-xs text-amber-200">
          <Clock className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            You are currently outside our standard SLA working hours. You can still submit tickets and our team will respond when business hours resume.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-line p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search my tickets..."
              className="bg-box border border-line pl-8 pr-3 py-1.5 text-xs text-white focus:border-accent w-60"
            />
          </div>

          {(['ALL', 'Open', 'Paused', 'Resolved'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setStatusFilter(cat)}
              className={`px-3 py-1.5 text-xs font-display uppercase tracking-wider border ${
                statusFilter === cat
                  ? 'bg-accent text-white border-accent'
                  : 'bg-box text-muted border-line hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowNewModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-accent text-white text-xs font-display uppercase tracking-wider hover:opacity-90"
        >
          <Plus className="w-3.5 h-3.5" />
          New Support Ticket
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-surface border border-line p-10 text-center space-y-3">
          <TicketIcon className="w-8 h-8 text-muted mx-auto" />
          <p className="text-sm text-white">No support tickets found.</p>
          <p className="text-xs text-muted">
            Check the Knowledge Base or raise a new support ticket for assistance.
          </p>
        </div>
      ) : (
        <div className="bg-surface border border-line divide-y divide-line">
          {filtered.map((t) => {
            const st = state.statuses.find((s) => s.id === t.statusId);
            const pri = state.priorities.find((p) => p.id === t.priorityId);
            return (
              <button
                key={t.id}
                onClick={() => onSelectTicket(t.id)}
                className="w-full text-left px-5 py-4 hover:bg-box/60 transition-colors flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-accent font-bold">{t.ticketNumber}</span>
                    <span className="text-sm font-semibold text-white">{t.subject}</span>
                  </div>
                  <div className="text-xs text-muted flex items-center gap-3">
                    <span>Updated {new Date(t.updatedAt).toLocaleString()}</span>
                    {t.resolutionBy && t.statusCategory !== 'Resolved' && (
                      <span className="flex items-center gap-1 text-slate-300">
                        <AlertCircle className="w-3 h-3 text-accent" />
                        Due {new Date(t.resolutionBy).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="px-2 py-0.5 text-[10px] font-mono uppercase border"
                    style={{ borderColor: pri?.color, color: pri?.color }}
                  >
                    {pri?.name}
                  </span>
                  <span
                    className="px-2 py-0.5 text-[10px] font-mono uppercase border"
                    style={{ borderColor: st?.color, color: st?.color }}
                  >
                    {st?.name}
                  </span>
                </div>
              </button>
            );
          })}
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
