import React, { useState } from 'react';
import { Phone, Plus } from 'lucide-react';
import { User } from '../../types';
import { CallDirection, CallStatus } from '../../types/helpdesk';
import { helpdeskStore } from '../../services/helpdesk/helpdeskStore';

interface CallLogsViewProps {
  user: User;
  onRefresh: () => void;
}

export const CallLogsView: React.FC<CallLogsViewProps> = ({ user, onRefresh }) => {
  const state = helpdeskStore.getState();
  const [showAdd, setShowAdd] = useState(false);
  const [direction, setDirection] = useState<CallDirection>('Inbound');
  const [callerNumber, setCallerNumber] = useState('');
  const [calleeNumber, setCalleeNumber] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(120);
  const [status, setStatus] = useState<CallStatus>('Completed');
  const [ticketId, setTicketId] = useState('');
  const [notes, setNotes] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!callerNumber.trim()) return;
    helpdeskStore.addCallLog(
      {
        direction,
        callerNumber: callerNumber.trim(),
        calleeNumber: calleeNumber.trim() || 'Support Desk',
        durationSeconds,
        status,
        ticketId: ticketId || undefined,
        agentUserId: user.id,
        notes,
      },
      user
    );
    setCallerNumber('');
    setNotes('');
    setShowAdd(false);
    onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between bg-surface border border-line p-4">
        <div className="flex items-center gap-2 text-white font-display text-xs uppercase tracking-wider">
          <Phone className="w-4 h-4 text-accent" />
          Call Logs & Telephony Adapter
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-white text-xs uppercase"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Call
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-surface border border-line p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <select value={direction} onChange={(e) => setDirection(e.target.value as CallDirection)} className="bg-box border border-line px-3 py-2 text-xs text-white">
            <option value="Inbound">Inbound</option>
            <option value="Outbound">Outbound</option>
          </select>
          <input value={callerNumber} onChange={(e) => setCallerNumber(e.target.value)} placeholder="Caller Number *" className="bg-box border border-line px-3 py-2 text-xs text-white" />
          <input value={calleeNumber} onChange={(e) => setCalleeNumber(e.target.value)} placeholder="Callee Number" className="bg-box border border-line px-3 py-2 text-xs text-white" />
          <input type="number" value={durationSeconds} onChange={(e) => setDurationSeconds(Number(e.target.value))} placeholder="Duration (sec)" className="bg-box border border-line px-3 py-2 text-xs text-white" />
          <select value={status} onChange={(e) => setStatus(e.target.value as CallStatus)} className="bg-box border border-line px-3 py-2 text-xs text-white">
            <option value="Completed">Completed</option>
            <option value="Missed">Missed</option>
            <option value="Voicemail">Voicemail</option>
          </select>
          <select value={ticketId} onChange={(e) => setTicketId(e.target.value)} className="bg-box border border-line px-3 py-2 text-xs text-white">
            <option value="">Link Ticket (Optional)</option>
            {state.tickets.map((t) => (
              <option key={t.id} value={t.id}>{t.ticketNumber} — {t.subject}</option>
            ))}
          </select>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Call notes..." className="md:col-span-2 bg-box border border-line px-3 py-2 text-xs text-white" />
          <button type="submit" className="px-4 py-2 bg-accent text-white text-xs uppercase">Save Log</button>
        </form>
      )}

      <div className="bg-surface border border-line divide-y divide-line">
        {state.callLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted">
            No call logs recorded yet. Log calls manually or post to <code className="text-accent">/api/helpdesk/call-logs</code>.
          </div>
        ) : (
          state.callLogs.map((c) => (
            <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-mono text-accent mr-2">{c.direction}</span>
                <strong className="text-white">{c.callerNumber}</strong> → <span className="text-slate-300">{c.calleeNumber}</span>
                {c.notes && <p className="text-muted mt-1">{c.notes}</p>}
              </div>
              <div className="flex items-center gap-3 font-mono text-muted">
                <span>{c.durationSeconds}s</span>
                <span className="px-2 py-0.5 border border-line text-white">{c.status}</span>
                <span>{new Date(c.createdAt).toLocaleString()}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
