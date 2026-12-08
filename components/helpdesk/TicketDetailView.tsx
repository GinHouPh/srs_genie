import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  Clock,
  Lock,
  MessageSquare,
  Send,
  Star,
  BookOpen,
  Zap,
  Activity,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ThumbsUp,
} from 'lucide-react';
import { User } from '../../types';
import {
  HelpDeskTicket,
  KBArticle,
  SavedReply,
  TicketActivity,
  TicketComment,
} from '../../types/helpdesk';
import { helpdeskStore } from '../../services/helpdesk/helpdeskStore';

interface TicketDetailViewProps {
  ticketId: string;
  user: User;
  onBack: () => void;
  onUpdated: () => void;
}

const REACTION_EMOJIS = ['👍', '✅', '👀'];

export const TicketDetailView: React.FC<TicketDetailViewProps> = ({
  ticketId,
  user,
  onBack,
  onUpdated,
}) => {
  const isAgent = user.role === 'admin' || user.role === 'staff';
  const detail = helpdeskStore.getTicketDetail(ticketId, user);
  const state = helpdeskStore.getState();

  const [replyBody, setReplyBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [citedArticleIds, setCitedArticleIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'conversation' | 'activity'>('conversation');
  const [showSavedReplies, setShowSavedReplies] = useState(false);
  const [showKBPicker, setShowKBPicker] = useState(false);
  const [csatRating, setCsatRating] = useState<number>(detail?.ticket.csatRating || 5);
  const [csatFeedback, setCsatFeedback] = useState<string>(detail?.ticket.csatFeedback || '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!detail) {
    return (
      <div className="bg-surface border border-line p-8 text-center">
        <p className="text-muted text-sm mb-4">Ticket not found or access denied.</p>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-box border border-line text-xs uppercase tracking-wider text-white hover:border-accent"
        >
          Back to Tickets
        </button>
      </div>
    );
  }

  const { ticket, comments, activities } = detail;
  const statusObj = state.statuses.find((s) => s.id === ticket.statusId);
  const priorityObj = state.priorities.find((p) => p.id === ticket.priorityId);
  const kbArticles = helpdeskStore.listKBArticles(user);

  const isSlaBreached =
    ticket.resolutionBy &&
    ticket.statusCategory !== 'Resolved' &&
    new Date(ticket.resolutionBy).getTime() < Date.now();

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!replyBody.trim()) {
      setErrorMsg('Reply message cannot be empty.');
      return;
    }
    try {
      helpdeskStore.addComment(
        ticket.id,
        replyBody,
        { isInternal: isAgent ? isInternal : false, citedArticleIds },
        user
      );
      setReplyBody('');
      setCitedArticleIds([]);
      onUpdated();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to post reply.');
    }
  };

  const handleStatusChange = (statusId: string) => {
    setErrorMsg(null);
    try {
      helpdeskStore.updateTicket(ticket.id, { statusId }, user);
      onUpdated();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update status.');
    }
  };

  const handlePriorityChange = (priorityId: string) => {
    try {
      helpdeskStore.updateTicket(ticket.id, { priorityId }, user);
      onUpdated();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update priority.');
    }
  };

  const handleAssignChange = (assignedToUserId: string) => {
    try {
      helpdeskStore.updateTicket(
        ticket.id,
        { assignedToUserId: assignedToUserId || undefined },
        user
      );
      onUpdated();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to assign ticket.');
    }
  };

  const handleInsertSavedReply = (sr: SavedReply) => {
    const resolved = sr.body
      .replace(/\{\{customer_name\}\}/g, ticket.raisedByName)
      .replace(/\{\{ticket_id\}\}/g, ticket.ticketNumber);
    setReplyBody((prev) => (prev ? `${prev}\n\n${resolved}` : resolved));
    setShowSavedReplies(false);
  };

  const handleInsertKBArticle = (art: KBArticle) => {
    const link = `[${art.title}](#kb/${art.slug})`;
    setReplyBody((prev) => (prev ? `${prev}\n\nReference: ${link}` : `Reference: ${link}`));
    setCitedArticleIds((prev) => (prev.includes(art.id) ? prev : [...prev, art.id]));
    setShowKBPicker(false);
  };

  const handleSubmitCsat = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      helpdeskStore.updateTicket(ticket.id, { csatRating, csatFeedback }, user);
      onUpdated();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save feedback.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-surface border border-line p-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-box border border-line text-xs uppercase tracking-wider text-muted hover:text-white hover:border-accent"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <span className="font-mono text-xs text-accent font-bold">{ticket.ticketNumber}</span>
          <h2 className="text-lg font-display font-bold text-white">{ticket.subject}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ticket.statusCategory === 'Paused' && (
            <span className="px-2.5 py-1 text-[11px] font-mono uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30">
              SLA Paused
            </span>
          )}
          {isSlaBreached && (
            <span className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono uppercase bg-red-500/15 text-red-400 border border-red-500/30">
              <AlertTriangle className="w-3 h-3" />
              SLA Breached
            </span>
          )}
          <span
            className="px-2.5 py-1 text-[11px] font-mono uppercase border"
            style={{
              borderColor: statusObj?.color || '#38bdf8',
              color: statusObj?.color || '#38bdf8',
            }}
          >
            {statusObj?.name || ticket.statusCategory}
          </span>
          <span
            className="px-2.5 py-1 text-[11px] font-mono uppercase border"
            style={{
              borderColor: priorityObj?.color || '#64748b',
              color: priorityObj?.color || '#64748b',
            }}
          >
            {priorityObj?.name || 'Medium'}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-2.5 text-xs">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Original Description */}
          <div className="bg-surface border border-line p-5">
            <div className="flex items-center justify-between text-xs text-muted mb-3 pb-2 border-b border-line">
              <span>
                Raised by <strong className="text-white">{ticket.raisedByName}</strong> ({ticket.raisedByEmail}) ·{' '}
                <span className="font-mono">{ticket.source}</span>
              </span>
              <span>{new Date(ticket.createdAt).toLocaleString()}</span>
            </div>
            <div className="prose prose-invert prose-sm max-w-none text-slate-200">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{ticket.description}</ReactMarkdown>
            </div>
            {ticket.customFields && Object.keys(ticket.customFields).length > 0 && (
              <div className="mt-4 pt-3 border-t border-line grid grid-cols-2 gap-2 text-xs">
                {Object.entries(ticket.customFields).map(([k, v]) => (
                  <div key={k} className="bg-box px-3 py-2 border border-line">
                    <span className="text-muted uppercase font-mono text-[10px] block">{k}</span>
                    <span className="text-white">{String(v)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tabs: Conversation / Activity */}
          <div className="flex border-b border-line gap-2">
            <button
              onClick={() => setActiveTab('conversation')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-display uppercase tracking-wider border-b-2 transition-colors ${
                activeTab === 'conversation'
                  ? 'border-accent text-white'
                  : 'border-transparent text-muted hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Conversation ({comments.length})
            </button>
            <button
              onClick={() => setActiveTab('activity')}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-display uppercase tracking-wider border-b-2 transition-colors ${
                activeTab === 'activity'
                  ? 'border-accent text-white'
                  : 'border-transparent text-muted hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Activity Timeline ({activities.length})
            </button>
          </div>

          {activeTab === 'conversation' ? (
            <div className="space-y-4">
              {comments.map((c: TicketComment) => (
                <div
                  key={c.id}
                  className={`p-4 border ${
                    c.isInternal
                      ? 'bg-amber-950/20 border-amber-500/40'
                      : 'bg-surface border-line'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-2">
                    <div className="flex items-center gap-2">
                      <strong className="text-white">{c.authorName}</strong>
                      <span className="px-1.5 py-0.5 text-[10px] font-mono uppercase bg-box border border-line text-muted">
                        {c.authorRole}
                      </span>
                      {c.isInternal && (
                        <span className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          <Lock className="w-2.5 h-2.5" />
                          Internal Note
                        </span>
                      )}
                    </div>
                    <span className="text-muted text-[11px]">{new Date(c.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="prose prose-invert prose-sm max-w-none text-slate-200">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{c.body}</ReactMarkdown>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    {REACTION_EMOJIS.map((emoji) => {
                      const count = (c.reactions[emoji] || []).length;
                      const reacted = (c.reactions[emoji] || []).includes(user.id);
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            helpdeskStore.toggleReaction(c.id, emoji, user.id);
                            onUpdated();
                          }}
                          className={`px-2 py-0.5 text-xs border transition-colors ${
                            reacted
                              ? 'border-accent bg-accent/20 text-white'
                              : 'border-line bg-box text-muted hover:text-white'
                          }`}
                        >
                          {emoji} {count > 0 ? count : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Reply Composer */}
              <form onSubmit={handleSendReply} className="bg-surface border border-line p-4 space-y-3">
                {isAgent && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsInternal(false)}
                        className={`px-3 py-1 text-xs font-display uppercase tracking-wider border ${
                          !isInternal
                            ? 'bg-accent text-white border-accent'
                            : 'bg-box text-muted border-line hover:text-white'
                        }`}
                      >
                        Public Reply
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsInternal(true)}
                        className={`flex items-center gap-1.5 px-3 py-1 text-xs font-display uppercase tracking-wider border ${
                          isInternal
                            ? 'bg-amber-600 text-white border-amber-500'
                            : 'bg-box text-muted border-line hover:text-white'
                        }`}
                      >
                        <Lock className="w-3 h-3" />
                        Internal Note
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowSavedReplies(!showSavedReplies);
                          setShowKBPicker(false);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 text-xs bg-box border border-line text-muted hover:text-white hover:border-accent"
                      >
                        <Zap className="w-3 h-3 text-accent" />
                        Saved Reply
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowKBPicker(!showKBPicker);
                          setShowSavedReplies(false);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 text-xs bg-box border border-line text-muted hover:text-white hover:border-accent"
                      >
                        <BookOpen className="w-3 h-3 text-accent" />
                        Cite KB
                      </button>
                    </div>
                  </div>
                )}

                {showSavedReplies && isAgent && (
                  <div className="bg-box border border-line p-3 space-y-2 max-h-40 overflow-y-auto">
                    <p className="text-[10px] font-mono uppercase text-muted">Insert Saved Reply</p>
                    {state.savedReplies.map((sr) => (
                      <button
                        key={sr.id}
                        type="button"
                        onClick={() => handleInsertSavedReply(sr)}
                        className="w-full text-left px-3 py-2 bg-surface border border-line hover:border-accent text-xs text-white"
                      >
                        <div className="font-semibold">{sr.title}</div>
                        <div className="text-muted truncate">{sr.body}</div>
                      </button>
                    ))}
                  </div>
                )}

                {showKBPicker && isAgent && (
                  <div className="bg-box border border-line p-3 space-y-2 max-h-40 overflow-y-auto">
                    <p className="text-[10px] font-mono uppercase text-muted">Cite Knowledge Base Article</p>
                    {kbArticles.map((art) => (
                      <button
                        key={art.id}
                        type="button"
                        onClick={() => handleInsertKBArticle(art)}
                        className="w-full text-left px-3 py-2 bg-surface border border-line hover:border-accent text-xs text-white flex items-center justify-between"
                      >
                        <span>{art.title}</span>
                        <span className="text-[10px] font-mono text-muted">{art.access}</span>
                      </button>
                    ))}
                  </div>
                )}

                <textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  rows={4}
                  placeholder={
                    isInternal
                      ? 'Write an internal note (visible only to staff/admin)...'
                      : 'Write a reply (Markdown supported)...'
                  }
                  className="w-full bg-box border border-line px-3 py-2 text-sm text-white placeholder:text-muted focus:outline-none focus:border-accent"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-4 py-2 bg-accent text-white text-xs font-display uppercase tracking-wider hover:opacity-90"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isInternal ? 'Post Internal Note' : 'Send Reply'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-surface border border-line p-4 space-y-3">
              {activities.map((act: TicketActivity) => (
                <div key={act.id} className="flex items-center justify-between text-xs py-2 border-b border-line last:border-0">
                  <div>
                    <strong className="text-white">{act.actorName}</strong>{' '}
                    <span className="text-muted">updated</span>{' '}
                    <span className="font-mono text-accent">{act.field}</span>
                    {act.oldValue && act.newValue ? (
                      <span className="text-slate-300">
                        {' '}
                        from <em>{act.oldValue}</em> to <strong>{act.newValue}</strong>
                      </span>
                    ) : act.newValue ? (
                      <span className="text-slate-300"> → <strong>{act.newValue}</strong></span>
                    ) : null}
                  </div>
                  <span className="text-muted text-[11px]">{new Date(act.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* SLA & Timing Card */}
          <div className="bg-surface border border-line p-4 space-y-3">
            <h3 className="text-xs font-display uppercase tracking-wider text-white flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-accent" />
              SLA & Timestamps
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted">Response Due:</span>
                <span className="text-white font-mono">
                  {ticket.responseBy ? new Date(ticket.responseBy).toLocaleString() : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Resolution Due:</span>
                <span className="text-white font-mono">
                  {ticket.resolutionBy ? new Date(ticket.resolutionBy).toLocaleString() : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">First Responded:</span>
                <span className="text-emerald-400 font-mono">
                  {ticket.firstRespondedOn ? new Date(ticket.firstRespondedOn).toLocaleString() : 'Pending'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Hold Time:</span>
                <span className="text-white font-mono">{Math.round(ticket.totalHoldSeconds / 60)}m</span>
              </div>
            </div>
          </div>

          {/* Agent Controls or Client Actions */}
          {isAgent ? (
            <div className="bg-surface border border-line p-4 space-y-3">
              <h3 className="text-xs font-display uppercase tracking-wider text-white">Ticket Properties</h3>
              <div>
                <label className="block text-[10px] font-mono uppercase text-muted mb-1">Status</label>
                <select
                  value={ticket.statusId}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent"
                >
                  {state.statuses.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.statusCategory})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-muted mb-1">Priority</label>
                <select
                  value={ticket.priorityId}
                  onChange={(e) => handlePriorityChange(e.target.value)}
                  className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent"
                >
                  {state.priorities.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-muted mb-1">Assigned Agent</label>
                <select
                  value={ticket.assignedToUserId || ''}
                  onChange={(e) => handleAssignChange(e.target.value)}
                  className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent"
                >
                  <option value="">Unassigned</option>
                  {state.agents.map((a) => (
                    <option key={a.userId} value={a.userId}>
                      {a.name} ({a.availability})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="bg-surface border border-line p-4 space-y-3">
              <h3 className="text-xs font-display uppercase tracking-wider text-white">Actions</h3>
              {ticket.statusCategory === 'Resolved' && state.settings.allowClientReopen ? (
                <button
                  onClick={() => handleStatusChange(state.settings.reopenStatusId || 'st-open')}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-box border border-line text-xs uppercase tracking-wider text-white hover:border-accent"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-accent" />
                  Reopen Ticket
                </button>
              ) : ticket.statusCategory !== 'Resolved' ? (
                <button
                  onClick={() => handleStatusChange('st-resolved')}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-emerald-600/20 border border-emerald-500/40 text-xs uppercase tracking-wider text-emerald-300 hover:bg-emerald-600/30"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark as Resolved
                </button>
              ) : null}

              {/* CSAT Feedback */}
              {ticket.statusCategory === 'Resolved' && (
                <form onSubmit={handleSubmitCsat} className="pt-3 border-t border-line space-y-2">
                  <label className="block text-[10px] font-mono uppercase text-muted">
                    Rate Your Support Experience
                  </label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setCsatRating(n)}
                        className={`p-1.5 border ${
                          csatRating >= n
                            ? 'border-amber-400 text-amber-400 bg-amber-500/10'
                            : 'border-line text-muted bg-box'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5 fill-current" />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={csatFeedback}
                    onChange={(e) => setCsatFeedback(e.target.value)}
                    rows={2}
                    placeholder="Optional feedback..."
                    className="w-full bg-box border border-line px-2.5 py-1.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-accent text-white text-xs uppercase tracking-wider"
                  >
                    <ThumbsUp className="w-3 h-3" />
                    {ticket.csatRating ? 'Update Feedback' : 'Submit Feedback'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
