import React from 'react';
import { BarChart3, Clock, AlertTriangle, CheckCircle2, Ticket as TicketIcon } from 'lucide-react';
import { helpdeskStore } from '../../services/helpdesk/helpdeskStore';
import { calcElapsedBusinessSeconds } from '../../services/helpdesk/slaCalculator';

export const HelpDeskAnalyticsView: React.FC = () => {
  const state = helpdeskStore.getState();
  const tickets = state.tickets;
  const nowMs = Date.now();

  const openCount = tickets.filter((t) => t.statusCategory === 'Open').length;
  const pausedCount = tickets.filter((t) => t.statusCategory === 'Paused').length;
  const resolvedCount = tickets.filter((t) => t.statusCategory === 'Resolved').length;
  const breachedCount = tickets.filter(
    (t) =>
      (t.resolutionBy && t.statusCategory !== 'Resolved' && new Date(t.resolutionBy).getTime() < nowMs) ||
      (t.resolutionBy && t.resolutionDate && new Date(t.resolutionDate).getTime() > new Date(t.resolutionBy).getTime())
  ).length;

  const responseTimesMin = tickets
    .filter((t) => t.firstRespondedOn)
    .map((t) => {
      const sla = state.slas.find((s) => s.id === t.slaId);
      const hol = sla?.holidayListId ? state.holidayLists.find((h) => h.id === sla.holidayListId) : undefined;
      return Math.round(calcElapsedBusinessSeconds(new Date(t.createdAt), new Date(t.firstRespondedOn!), sla, hol) / 60);
    });

  const avgResponseMin =
    responseTimesMin.length > 0
      ? Math.round(responseTimesMin.reduce((a, b) => a + b, 0) / responseTimesMin.length)
      : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-surface border border-line p-4">
          <div className="text-[10px] font-mono uppercase text-muted flex items-center gap-1.5">
            <TicketIcon className="w-3.5 h-3.5 text-accent" /> Total Tickets
          </div>
          <div className="text-2xl font-display font-bold text-white mt-1">{tickets.length}</div>
        </div>
        <div className="bg-surface border border-line p-4">
          <div className="text-[10px] font-mono uppercase text-muted">Open</div>
          <div className="text-2xl font-display font-bold text-sky-400 mt-1">{openCount}</div>
        </div>
        <div className="bg-surface border border-line p-4">
          <div className="text-[10px] font-mono uppercase text-muted">Paused / Hold</div>
          <div className="text-2xl font-display font-bold text-amber-400 mt-1">{pausedCount}</div>
        </div>
        <div className="bg-surface border border-line p-4">
          <div className="text-[10px] font-mono uppercase text-muted flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Resolved
          </div>
          <div className="text-2xl font-display font-bold text-emerald-400 mt-1">{resolvedCount}</div>
        </div>
        <div className="bg-surface border border-line p-4">
          <div className="text-[10px] font-mono uppercase text-muted flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" /> SLA Breached
          </div>
          <div className="text-2xl font-display font-bold text-red-400 mt-1">{breachedCount}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-surface border border-line p-5 space-y-3">
          <h3 className="font-display text-xs uppercase tracking-wider text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-accent" />
            SLA Performance (Business Minutes)
          </h3>
          <div className="text-sm text-slate-300">
            Average First Response Time: <strong className="text-white font-mono">{avgResponseMin} min</strong>
          </div>
          <div className="text-sm text-slate-300">
            SLA Compliance Rate:{' '}
            <strong className="text-emerald-400 font-mono">
              {tickets.length > 0 ? Math.round(((tickets.length - breachedCount) / tickets.length) * 100) : 100}%
            </strong>
          </div>
        </div>

        <div className="bg-surface border border-line p-5 space-y-3">
          <h3 className="font-display text-xs uppercase tracking-wider text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-accent" />
            Agent Workload
          </h3>
          <div className="space-y-2 text-xs">
            {state.agents.map((a) => {
              const count = tickets.filter((t) => t.assignedToUserId === a.userId && t.statusCategory !== 'Resolved').length;
              return (
                <div key={a.userId} className="flex items-center justify-between bg-box px-3 py-2 border border-line">
                  <span className="text-white">{a.name} ({a.availability})</span>
                  <span className="font-mono text-accent">{count} active</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
