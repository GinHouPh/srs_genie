import {
  AssignmentRule,
  CallLog,
  CustomView,
  HelpDeskCustomer,
  HelpDeskNotification,
  HelpDeskSettings,
  HelpDeskStateSnapshot,
  HelpDeskTicket,
  HolidayList,
  KBArticle,
  KBArticleAccess,
  KBCategory,
  SavedReply,
  SLAPolicy,
  SupportAgent,
  SupportTeam,
  TicketActivity,
  TicketAttachment,
  TicketComment,
  TicketPriority,
  TicketSource,
  TicketStatus,
  TicketTemplate,
  TicketType,
} from '../../types/helpdesk';
import { User } from '../../types';
import { createInitialHelpDeskSeed } from './helpdeskSeed';
import { helpdeskApi } from './helpdeskApi';
import { addBusinessMinutes, calcElapsedBusinessSeconds, computeInitialSLATimestamps } from './slaCalculator';
import { evaluateAssignmentRules } from './assignmentEngine';
import { searchKBArticles } from './kbSearch';

const STORAGE_KEY = 'srs_hd_state_v1';
let memoryFallback: HelpDeskStateSnapshot | null = null;

function uuid(prefix = 'hd'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function isAgentOrAdmin(user: Pick<User, 'role'>): boolean {
  return user.role === 'admin' || user.role === 'staff';
}

function readState(): HelpDeskStateSnapshot {
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as HelpDeskStateSnapshot;
    } catch {
      // fall through to seed
    }
  } else if (memoryFallback) {
    return memoryFallback;
  }
  const seed = createInitialHelpDeskSeed();
  writeState(seed, false);
  return seed;
}

function writeState(state: HelpDeskStateSnapshot, syncRemote = true): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  } else {
    memoryFallback = state;
  }
  if (syncRemote) {
    void helpdeskApi.syncSnapshot(state);
  }
}

function canClientAccessTicket(ticket: HelpDeskTicket, user: Pick<User, 'id' | 'role' | 'tenantId'>): boolean {
  if (isAgentOrAdmin(user)) return true;
  if (user.tenantId && ticket.tenantId) {
    return ticket.tenantId === user.tenantId;
  }
  return ticket.raisedByUserId === user.id;
}

export interface CreateTicketInput {
  subject: string;
  description: string;
  priorityId: string;
  typeId?: string;
  templateId?: string;
  customFields?: Record<string, string | boolean>;
  source?: TicketSource;
  attachments?: TicketAttachment[];
  tags?: string[];
}

export const helpdeskStore = {
  getState(): HelpDeskStateSnapshot {
    return readState();
  },

  resetForTesting(): void {
    const seed = createInitialHelpDeskSeed();
    memoryFallback = seed;
    writeState(seed, false);
  },

  async hydrateFromServer(): Promise<boolean> {
    const remote = await helpdeskApi.fetchSnapshot();
    if (remote) {
      writeState(remote, false);
      return true;
    }
    return false;
  },

  // --- TICKETS ---

  listTickets(user: Pick<User, 'id' | 'role' | 'tenantId'>): HelpDeskTicket[] {
    const state = readState();
    return state.tickets
      .filter((t) => canClientAccessTicket(t, user))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  getTicketDetail(
    ticketId: string,
    user: Pick<User, 'id' | 'role' | 'tenantId'>
  ): { ticket: HelpDeskTicket; comments: TicketComment[]; activities: TicketActivity[] } | null {
    const state = readState();
    const ticket = state.tickets.find((t) => t.id === ticketId);
    if (!ticket || !canClientAccessTicket(ticket, user)) return null;

    const agent = isAgentOrAdmin(user);
    const comments = state.comments
      .filter((c) => c.ticketId === ticketId && (agent || !c.isInternal))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const activities = state.activities
      .filter((a) => a.ticketId === ticketId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    return { ticket, comments, activities };
  },

  createTicket(input: CreateTicketInput, user: User): HelpDeskTicket {
    if (!input.subject.trim() || !input.description.trim()) {
      throw new Error('HD_VALIDATION_ERROR: Subject and description are required.');
    }
    const state = readState();
    const now = new Date();
    const nowIso = now.toISOString();

    const defaultStatus =
      state.statuses.find((s) => s.id === state.settings.defaultTicketStatusId) ||
      state.statuses.find((s) => s.isDefaultOpen) ||
      state.statuses[0];

    const defaultSla = state.slas.find((s) => s.isDefault && s.enabled) || state.slas.find((s) => s.enabled);
    const holidayList = defaultSla?.holidayListId
      ? state.holidayLists.find((h) => h.id === defaultSla.holidayListId)
      : undefined;

    const slaTimes = computeInitialSLATimestamps(now, input.priorityId, defaultSla, holidayList);
    const assignment = evaluateAssignmentRules(
      { priorityId: input.priorityId, typeId: input.typeId },
      state.assignmentRules,
      state.agents,
      state.tickets
    );

    if (assignment.matchedRuleId && assignment.assignedToUserId) {
      const rule = state.assignmentRules.find((r) => r.id === assignment.matchedRuleId);
      if (rule) rule.lastAssignedAgentId = assignment.assignedToUserId;
    }

    const seq = state.nextTicketSeq || state.tickets.length + 1;
    state.nextTicketSeq = seq + 1;

    const ticket: HelpDeskTicket = {
      id: uuid('tkt'),
      ticketNumber: `TKT-${String(seq).padStart(4, '0')}`,
      subject: input.subject.trim(),
      description: input.description.trim(),
      statusId: defaultStatus.id,
      statusCategory: defaultStatus.statusCategory,
      priorityId: input.priorityId,
      typeId: input.typeId,
      templateId: input.templateId,
      customFields: input.customFields,
      source: input.source || 'Portal',
      raisedByUserId: user.id,
      raisedByName: user.name,
      raisedByEmail: user.email,
      tenantId: user.tenantId || user.id,
      assignedToUserId: assignment.assignedToUserId,
      teamId: assignment.teamId,
      slaId: defaultSla?.id,
      responseBy: slaTimes.responseBy,
      resolutionBy: slaTimes.resolutionBy,
      totalHoldSeconds: 0,
      tags: input.tags || [],
      attachments: input.attachments || [],
      linkedTicketIds: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    state.tickets.unshift(ticket);
    state.activities.push({
      id: uuid('act'),
      ticketId: ticket.id,
      actorId: user.id,
      actorName: user.name,
      field: 'created',
      newValue: ticket.ticketNumber,
      createdAt: nowIso,
    });

    if (assignment.assignedToUserId) {
      state.notifications.unshift({
        id: uuid('notif'),
        userId: assignment.assignedToUserId,
        ticketId: ticket.id,
        title: `Assigned ${ticket.ticketNumber}`,
        message: ticket.subject,
        isRead: false,
        createdAt: nowIso,
      });
    }

    writeState(state);
    return ticket;
  },

  updateTicket(
    ticketId: string,
    patch: Partial<
      Pick<
        HelpDeskTicket,
        'statusId' | 'priorityId' | 'typeId' | 'assignedToUserId' | 'teamId' | 'tags' | 'csatRating' | 'csatFeedback'
      >
    >,
    user: Pick<User, 'id' | 'name' | 'role' | 'tenantId'>
  ): HelpDeskTicket {
    const state = readState();
    const ticket = state.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error('HD_NOT_FOUND: Ticket not found.');
    if (!canClientAccessTicket(ticket, user)) throw new Error('HD_FORBIDDEN: Access denied.');

    const agent = isAgentOrAdmin(user);
    const now = new Date();
    const nowIso = now.toISOString();

    if (!agent) {
      // Clients can only submit CSAT on Resolved tickets or reopen/close
      if (patch.csatRating !== undefined) {
        if (ticket.statusCategory !== 'Resolved') {
          throw new Error('HD_VALIDATION_ERROR: CSAT feedback is only allowed on resolved tickets.');
        }
        ticket.csatRating = patch.csatRating;
        ticket.csatFeedback = patch.csatFeedback;
      }
      if (patch.statusId && patch.statusId !== ticket.statusId) {
        const targetStatus = state.statuses.find((s) => s.id === patch.statusId);
        if (!targetStatus) throw new Error('HD_NOT_FOUND: Status not found.');
        const isReopen = ticket.statusCategory === 'Resolved' && targetStatus.statusCategory === 'Open' && state.settings.allowClientReopen;
        const isClientClose = targetStatus.statusCategory === 'Resolved';
        if (!isReopen && !isClientClose) {
          throw new Error('HD_FORBIDDEN: Clients cannot set this status.');
        }
        this._applyStatusChange(state, ticket, targetStatus, user, now);
      }
      ticket.updatedAt = nowIso;
      writeState(state);
      return ticket;
    }

    const logChange = (field: string, oldVal?: string, newVal?: string) => {
      if (oldVal === newVal) return;
      state.activities.push({
        id: uuid('act'),
        ticketId: ticket.id,
        actorId: user.id,
        actorName: user.name,
        field,
        oldValue: oldVal || '—',
        newValue: newVal || '—',
        createdAt: nowIso,
      });
    };

    if (patch.statusId && patch.statusId !== ticket.statusId) {
      const targetStatus = state.statuses.find((s) => s.id === patch.statusId);
      if (!targetStatus) throw new Error('HD_NOT_FOUND: Status not found.');
      this._applyStatusChange(state, ticket, targetStatus, user, now);
    }

    if (patch.priorityId && patch.priorityId !== ticket.priorityId) {
      const oldP = state.priorities.find((p) => p.id === ticket.priorityId)?.name;
      const newP = state.priorities.find((p) => p.id === patch.priorityId)?.name;
      ticket.priorityId = patch.priorityId;
      logChange('priority', oldP, newP);
    }

    if (patch.typeId !== undefined && patch.typeId !== ticket.typeId) {
      logChange('type', ticket.typeId, patch.typeId);
      ticket.typeId = patch.typeId;
    }

    if (patch.assignedToUserId !== undefined && patch.assignedToUserId !== ticket.assignedToUserId) {
      logChange('assignee', ticket.assignedToUserId, patch.assignedToUserId);
      ticket.assignedToUserId = patch.assignedToUserId;
      if (patch.assignedToUserId) {
        state.notifications.unshift({
          id: uuid('notif'),
          userId: patch.assignedToUserId,
          ticketId: ticket.id,
          title: `Assigned ${ticket.ticketNumber}`,
          message: ticket.subject,
          isRead: false,
          createdAt: nowIso,
        });
      }
    }

    if (patch.teamId !== undefined && patch.teamId !== ticket.teamId) {
      logChange('team', ticket.teamId, patch.teamId);
      ticket.teamId = patch.teamId;
    }

    if (patch.tags !== undefined) {
      ticket.tags = patch.tags;
    }

    ticket.updatedAt = nowIso;
    writeState(state);
    return ticket;
  },

  _applyStatusChange(
    state: HelpDeskStateSnapshot,
    ticket: HelpDeskTicket,
    targetStatus: TicketStatus,
    actor: Pick<User, 'id' | 'name'>,
    now: Date
  ): void {
    const nowIso = now.toISOString();
    const prevCategory = ticket.statusCategory;
    const prevName = state.statuses.find((s) => s.id === ticket.statusId)?.name || ticket.statusId;

    // Handle SLA pause / resume (DR-008)
    const sla = ticket.slaId ? state.slas.find((s) => s.id === ticket.slaId) : undefined;
    const holidayList = sla?.holidayListId
      ? state.holidayLists.find((h) => h.id === sla.holidayListId)
      : undefined;

    if (prevCategory !== 'Paused' && targetStatus.statusCategory === 'Paused') {
      ticket.onHoldSince = nowIso;
    } else if (prevCategory === 'Paused' && targetStatus.statusCategory !== 'Paused' && ticket.onHoldSince) {
      const holdSeconds = calcElapsedBusinessSeconds(new Date(ticket.onHoldSince), now, sla, holidayList);
      ticket.totalHoldSeconds += holdSeconds;
      const holdMinutes = Math.ceil(holdSeconds / 60);
      if (holdMinutes > 0 && sla) {
        if (ticket.responseBy && !ticket.firstRespondedOn) {
          ticket.responseBy = addBusinessMinutes(new Date(ticket.responseBy), holdMinutes, sla, holidayList).toISOString();
        }
        if (ticket.resolutionBy) {
          ticket.resolutionBy = addBusinessMinutes(new Date(ticket.resolutionBy), holdMinutes, sla, holidayList).toISOString();
        }
      }
      ticket.onHoldSince = undefined;
    }

    if (targetStatus.statusCategory === 'Resolved') {
      ticket.resolutionDate = nowIso;
    } else if (prevCategory === 'Resolved') {
      ticket.resolutionDate = undefined;
    }

    ticket.statusId = targetStatus.id;
    ticket.statusCategory = targetStatus.statusCategory;

    state.activities.push({
      id: uuid('act'),
      ticketId: ticket.id,
      actorId: actor.id,
      actorName: actor.name,
      field: 'status',
      oldValue: prevName,
      newValue: targetStatus.name,
      createdAt: nowIso,
    });
  },

  bulkUpdateTickets(
    ticketIds: string[],
    patch: Partial<Pick<HelpDeskTicket, 'statusId' | 'priorityId' | 'assignedToUserId'>>,
    user: Pick<User, 'id' | 'name' | 'role' | 'tenantId'>
  ): void {
    if (!isAgentOrAdmin(user)) throw new Error('HD_FORBIDDEN: Bulk update is agent-only.');
    for (const id of ticketIds) {
      this.updateTicket(id, patch, user);
    }
  },

  mergeTickets(primaryId: string, secondaryId: string, user: Pick<User, 'id' | 'name' | 'role'>): void {
    if (!isAgentOrAdmin(user)) throw new Error('HD_FORBIDDEN: Merge is agent-only.');
    if (primaryId === secondaryId) throw new Error('HD_VALIDATION_ERROR: Cannot merge a ticket into itself.');

    const state = readState();
    const primary = state.tickets.find((t) => t.id === primaryId);
    const secondary = state.tickets.find((t) => t.id === secondaryId);
    if (!primary || !secondary) throw new Error('HD_NOT_FOUND: Ticket not found.');

    const resolvedStatus = state.statuses.find((s) => s.statusCategory === 'Resolved') || state.statuses[0];
    const now = new Date();
    const nowIso = now.toISOString();

    secondary.mergedIntoId = primary.id;
    if (!primary.linkedTicketIds.includes(secondary.id)) {
      primary.linkedTicketIds.push(secondary.id);
    }
    this._applyStatusChange(state, secondary, resolvedStatus, user, now);

    state.activities.push({
      id: uuid('act'),
      ticketId: primary.id,
      actorId: user.id,
      actorName: user.name,
      field: 'merged',
      newValue: `Merged ${secondary.ticketNumber} into ${primary.ticketNumber}`,
      createdAt: nowIso,
    });

    writeState(state);
  },

  // --- COMMENTS & REACTIONS ---

  addComment(
    ticketId: string,
    body: string,
    options: { isInternal?: boolean; attachments?: TicketAttachment[]; citedArticleIds?: string[] },
    user: Pick<User, 'id' | 'name' | 'role' | 'tenantId'>
  ): TicketComment {
    if (!body.trim()) throw new Error('HD_VALIDATION_ERROR: Comment body cannot be empty.');
    const state = readState();
    const ticket = state.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error('HD_NOT_FOUND: Ticket not found.');
    if (!canClientAccessTicket(ticket, user)) throw new Error('HD_FORBIDDEN: Access denied.');

    const agent = isAgentOrAdmin(user);
    if (options.isInternal && !agent) {
      throw new Error('HD_FORBIDDEN: Clients cannot create internal notes.');
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const isInternal = Boolean(options.isInternal);

    const comment: TicketComment = {
      id: uuid('cmt'),
      ticketId,
      authorId: user.id,
      authorName: user.name,
      authorRole: user.role,
      body: body.trim(),
      isInternal,
      attachments: options.attachments || [],
      reactions: {},
      citedArticleIds: options.citedArticleIds,
      createdAt: nowIso,
    };

    state.comments.push(comment);

    // DR-009: Stamp firstRespondedOn on first agent public reply
    if (agent && !isInternal && !ticket.firstRespondedOn) {
      ticket.firstRespondedOn = nowIso;
    }

    // Resume Paused ticket when client replies
    if (!agent && ticket.statusCategory === 'Paused') {
      const openStatus =
        state.statuses.find((s) => s.id === state.settings.defaultTicketStatusId) ||
        state.statuses.find((s) => s.statusCategory === 'Open');
      if (openStatus) {
        this._applyStatusChange(state, ticket, openStatus, user, now);
      }
    }

    // Notify counterpart
    if (agent && !isInternal && ticket.raisedByUserId !== user.id) {
      state.notifications.unshift({
        id: uuid('notif'),
        userId: ticket.raisedByUserId,
        ticketId: ticket.id,
        title: `New reply on ${ticket.ticketNumber}`,
        message: `${user.name}: ${body.trim().slice(0, 80)}`,
        isRead: false,
        createdAt: nowIso,
      });
    } else if (!agent && ticket.assignedToUserId) {
      state.notifications.unshift({
        id: uuid('notif'),
        userId: ticket.assignedToUserId,
        ticketId: ticket.id,
        title: `Client reply on ${ticket.ticketNumber}`,
        message: `${user.name}: ${body.trim().slice(0, 80)}`,
        isRead: false,
        createdAt: nowIso,
      });
    }

    ticket.updatedAt = nowIso;
    writeState(state);
    return comment;
  },

  toggleReaction(commentId: string, emoji: string, userId: string): void {
    const state = readState();
    const comment = state.comments.find((c) => c.id === commentId);
    if (!comment) return;
    const list = comment.reactions[emoji] || [];
    if (list.includes(userId)) {
      comment.reactions[emoji] = list.filter((id) => id !== userId);
    } else {
      comment.reactions[emoji] = [...list, userId];
    }
    writeState(state);
  },

  // --- KNOWLEDGE BASE ---

  listKBCategories(user?: Pick<User, 'role'> | null): KBCategory[] {
    const state = readState();
    const agent = user ? isAgentOrAdmin(user) : false;
    if (agent) {
      return [...state.kbCategories].sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || a.pinOrder - b.pinOrder);
    }
    // DR-018: Readers only see categories with >=1 readable published article
    const readableArticles = this.listKBArticles(user).filter((a) => a.status === 'Published');
    const directCatIds = new Set(readableArticles.map((a) => a.categoryId).filter(Boolean) as string[]);
    const visibleIds = new Set<string>(directCatIds);
    for (const cat of state.kbCategories) {
      if (cat.parentCategoryId && directCatIds.has(cat.id)) {
        visibleIds.add(cat.parentCategoryId);
      }
    }
    return state.kbCategories
      .filter((c) => visibleIds.has(c.id))
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || a.pinOrder - b.pinOrder);
  },

  saveKBCategory(cat: Omit<KBCategory, 'id'> & { id?: string }, user: Pick<User, 'role'>): KBCategory {
    if (!isAgentOrAdmin(user)) throw new Error('HD_FORBIDDEN: Agent/Admin only.');
    const state = readState();

    if (cat.parentCategoryId) {
      const parent = state.kbCategories.find((c) => c.id === cat.parentCategoryId);
      if (!parent) throw new Error('HD_NOT_FOUND: Parent category not found.');
      if (parent.parentCategoryId) {
        throw new Error('HD_VALIDATION_ERROR: Subcategories can only be nested 1 level deep.');
      }
      if (cat.isPinned) {
        throw new Error('HD_VALIDATION_ERROR: Subcategories cannot be pinned.');
      }
    }

    if (cat.id) {
      const existing = state.kbCategories.find((c) => c.id === cat.id);
      if (!existing) throw new Error('HD_NOT_FOUND: Category not found.');
      if (existing.isSystemGeneral && cat.name !== existing.name) {
        throw new Error('HD_VALIDATION_ERROR: The General category cannot be renamed.');
      }
      Object.assign(existing, cat);
      writeState(state);
      return existing;
    }

    const created: KBCategory = { ...cat, id: uuid('cat') };
    state.kbCategories.push(created);
    writeState(state);
    return created;
  },

  deleteKBCategory(categoryId: string, user: Pick<User, 'role'>): void {
    if (!isAgentOrAdmin(user)) throw new Error('HD_FORBIDDEN: Agent/Admin only.');
    const state = readState();
    const target = state.kbCategories.find((c) => c.id === categoryId);
    if (!target) throw new Error('HD_NOT_FOUND: Category not found.');
    if (target.isSystemGeneral) {
      throw new Error('HD_VALIDATION_ERROR: The General category cannot be deleted.');
    }

    const fallbackId = target.parentCategoryId || 'cat-general';
    for (const art of state.kbArticles) {
      if (art.categoryId === categoryId) {
        art.categoryId = fallbackId;
      }
    }
    // Re-parent subcategories if deleting top-level
    for (const sub of state.kbCategories) {
      if (sub.parentCategoryId === categoryId) {
        sub.parentCategoryId = null;
      }
    }
    state.kbCategories = state.kbCategories.filter((c) => c.id !== categoryId);
    writeState(state);
  },

  listKBArticles(user?: Pick<User, 'role'> | null, searchQuery = ''): KBArticle[] {
    const state = readState();
    const agent = user ? isAgentOrAdmin(user) : false;
    const isAuthenticated = Boolean(user);

    const allowedAccess = new Set<KBArticleAccess>(['Public']);
    if (isAuthenticated) allowedAccess.add('Customers');
    if (agent) allowedAccess.add('Private');

    const visible = state.kbArticles.filter((a) => {
      if (!allowedAccess.has(a.access)) return false;
      if (!agent && a.status !== 'Published') return false;
      return true;
    });

    if (searchQuery.trim()) {
      return searchKBArticles(searchQuery, visible, state.settings.kbSearchConfig);
    }

    return visible.sort((a, b) => b.weight - a.weight || b.updatedAt.localeCompare(a.updatedAt));
  },

  saveKBArticle(
    input: Partial<KBArticle> & { title: string; content: string; access: KBArticleAccess },
    user: Pick<User, 'id' | 'name' | 'role'>
  ): KBArticle {
    if (!isAgentOrAdmin(user)) throw new Error('HD_FORBIDDEN: Agent/Admin only.');
    const state = readState();
    const nowIso = new Date().toISOString();

    if (input.id) {
      const existing = state.kbArticles.find((a) => a.id === input.id);
      if (!existing) throw new Error('HD_NOT_FOUND: Article not found.');
      Object.assign(existing, input, { updatedAt: nowIso });
      if (existing.status !== 'Published') {
        existing.isPinned = false;
      }
      if (existing.status === 'Archived') {
        existing.categoryId = null;
      }
      writeState(state);
      return existing;
    }

    const created: KBArticle = {
      id: uuid('art'),
      title: input.title.trim(),
      slug: input.slug || input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      content: input.content,
      categoryId: input.categoryId ?? 'cat-general',
      authorId: user.id,
      authorName: user.name,
      status: input.status || 'Draft',
      access: input.access,
      weight: input.weight ?? 0,
      isPinned: input.status === 'Published' ? Boolean(input.isPinned) : false,
      pinOrder: input.pinOrder ?? 1,
      views: 0,
      helpfulCount: 0,
      notHelpfulCount: 0,
      votedUserIds: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    state.kbArticles.unshift(created);
    writeState(state);
    return created;
  },

  voteKBArticle(articleId: string, helpful: boolean, userId: string): KBArticle {
    const state = readState();
    const art = state.kbArticles.find((a) => a.id === articleId);
    if (!art) throw new Error('HD_NOT_FOUND: Article not found.');
    if (!art.votedUserIds.includes(userId)) {
      art.votedUserIds.push(userId);
      if (helpful) art.helpfulCount += 1;
      else art.notHelpfulCount += 1;
      writeState(state);
    }
    return art;
  },

  // --- SAVED REPLIES, CUSTOM VIEWS, NOTIFICATIONS, CALL LOGS, SETTINGS ---

  saveSavedReply(reply: Omit<SavedReply, 'id'> & { id?: string }, user: Pick<User, 'role'>): SavedReply {
    if (!isAgentOrAdmin(user)) throw new Error('HD_FORBIDDEN: Agent/Admin only.');
    const state = readState();
    if (reply.id) {
      const existing = state.savedReplies.find((r) => r.id === reply.id);
      if (existing) {
        Object.assign(existing, reply);
        writeState(state);
        return existing;
      }
    }
    const created: SavedReply = { ...reply, id: uuid('sr') };
    state.savedReplies.push(created);
    writeState(state);
    return created;
  },

  deleteSavedReply(id: string, user: Pick<User, 'role'>): void {
    if (!isAgentOrAdmin(user)) throw new Error('HD_FORBIDDEN');
    const state = readState();
    state.savedReplies = state.savedReplies.filter((r) => r.id !== id);
    writeState(state);
  },

  saveCustomView(view: Omit<CustomView, 'id'> & { id?: string }, user: Pick<User, 'role'>): CustomView {
    if (!isAgentOrAdmin(user)) throw new Error('HD_FORBIDDEN');
    if (!view.name.trim()) throw new Error('HD_VALIDATION_ERROR: View name is required.');
    const state = readState();
    const created: CustomView = { ...view, id: view.id || uuid('view') };
    state.customViews = [...state.customViews.filter((v) => v.id !== created.id), created];
    writeState(state);
    return created;
  },

  deleteCustomView(id: string, user: Pick<User, 'role'>): void {
    if (!isAgentOrAdmin(user)) throw new Error('HD_FORBIDDEN');
    const state = readState();
    state.customViews = state.customViews.filter((v) => v.id !== id);
    writeState(state);
  },

  listNotifications(userId: string): HelpDeskNotification[] {
    return readState().notifications.filter((n) => n.userId === userId);
  },

  markNotificationRead(notificationId: string, userId: string): void {
    const state = readState();
    const n = state.notifications.find((item) => item.id === notificationId && item.userId === userId);
    if (n) {
      n.isRead = true;
      writeState(state);
    }
  },

  addCallLog(log: Omit<CallLog, 'id' | 'createdAt'>, user: Pick<User, 'role'>): CallLog {
    if (!isAgentOrAdmin(user)) throw new Error('HD_FORBIDDEN');
    const state = readState();
    const created: CallLog = { ...log, id: uuid('call'), createdAt: new Date().toISOString() };
    state.callLogs.unshift(created);
    writeState(state);
    return created;
  },

  updateAdminConfig(
    updater: (state: HelpDeskStateSnapshot) => void,
    user: Pick<User, 'role'>
  ): HelpDeskStateSnapshot {
    if (user.role !== 'admin' && user.role !== 'staff') {
      throw new Error('HD_FORBIDDEN: Admin/Staff access required.');
    }
    const state = readState();
    updater(state);
    writeState(state);
    return state;
  },
};
