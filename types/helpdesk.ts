export type TicketStatusCategory = 'Open' | 'Paused' | 'Resolved';
export type TicketSource = 'Portal' | 'Email' | 'Phone';
export type AgentAvailability = 'Available' | 'Busy' | 'Offline';
export type AssignmentStrategy = 'RoundRobin' | 'LoadBalance';
export type KBArticleStatus = 'Draft' | 'Published' | 'Archived';
export type KBArticleAccess = 'Public' | 'Customers' | 'Private';
export type SavedReplyScope = 'Personal' | 'Team';
export type CallDirection = 'Inbound' | 'Outbound';
export type CallStatus = 'Completed' | 'Missed' | 'Voicemail';

export interface TicketAttachment {
  id: string;
  name: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export interface TicketStatus {
  id: string;
  name: string;
  statusCategory: TicketStatusCategory;
  color: string;
  isDefaultOpen?: boolean;
  isDefaultReopen?: boolean;
}

export interface TicketPriority {
  id: string;
  name: 'Low' | 'Medium' | 'High' | 'Urgent' | string;
  sortOrder: number;
  color: string;
}

export interface TicketType {
  id: string;
  name: string;
  description?: string;
}

export interface CustomFieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox';
  required?: boolean;
  options?: string[];
}

export interface TicketTemplate {
  id: string;
  name: string;
  description?: string;
  defaultTypeId?: string;
  defaultPriorityId?: string;
  fields: CustomFieldDef[];
}

export interface SupportTeam {
  id: string;
  name: string;
  description?: string;
  agentIds: string[];
}

export interface SupportAgent {
  userId: string;
  name: string;
  email: string;
  availability: AgentAvailability;
  teamIds: string[];
}

export interface AssignmentRule {
  id: string;
  name: string;
  enabled: boolean;
  priority: number;
  strategy: AssignmentStrategy;
  matchPriorityIds: string[];
  matchTypeIds: string[];
  teamId?: string;
  agentIds: string[];
  lastAssignedAgentId?: string;
}

export interface ServiceDay {
  dayOfWeek: number; // 0 = Sun .. 6 = Sat
  enabled: boolean;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  breakStart?: string; // HH:mm
  breakEnd?: string; // HH:mm
}

export interface HolidayList {
  id: string;
  name: string;
  dates: string[]; // YYYY-MM-DD
}

export interface SLAPriorityTarget {
  priorityId: string;
  responseMinutes: number;
  resolutionMinutes: number;
}

export interface SLAPolicy {
  id: string;
  name: string;
  isDefault: boolean;
  enabled: boolean;
  holidayListId?: string;
  workingDays: ServiceDay[];
  priorityTargets: SLAPriorityTarget[];
}

export interface HelpDeskCustomer {
  id: string;
  name: string;
  tenantId: string;
  domain?: string;
  memberUserIds: string[];
  notes?: string;
}

export interface HelpDeskTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  statusId: string;
  statusCategory: TicketStatusCategory;
  priorityId: string;
  typeId?: string;
  templateId?: string;
  customFields?: Record<string, string | boolean>;
  source: TicketSource;
  raisedByUserId: string;
  raisedByName: string;
  raisedByEmail: string;
  tenantId?: string;
  customerId?: string;
  assignedToUserId?: string;
  teamId?: string;
  slaId?: string;
  responseBy?: string;
  resolutionBy?: string;
  firstRespondedOn?: string;
  onHoldSince?: string;
  totalHoldSeconds: number;
  resolutionDate?: string;
  tags: string[];
  attachments: TicketAttachment[];
  linkedTicketIds: string[];
  mergedIntoId?: string;
  csatRating?: number;
  csatFeedback?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TicketComment {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  authorRole: 'admin' | 'staff' | 'client';
  body: string;
  isInternal: boolean;
  attachments: TicketAttachment[];
  reactions: Record<string, string[]>;
  citedArticleIds?: string[];
  createdAt: string;
}

export interface TicketActivity {
  id: string;
  ticketId: string;
  actorId: string;
  actorName: string;
  field: string;
  oldValue?: string;
  newValue?: string;
  createdAt: string;
}

export interface KBCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parentCategoryId?: string | null;
  isPinned: boolean;
  pinOrder: number;
  isSystemGeneral?: boolean;
}

export interface KBArticle {
  id: string;
  title: string;
  slug: string;
  content: string;
  categoryId?: string | null;
  authorId: string;
  authorName: string;
  status: KBArticleStatus;
  access: KBArticleAccess;
  weight: number;
  isPinned: boolean;
  pinOrder: number;
  views: number;
  helpfulCount: number;
  notHelpfulCount: number;
  votedUserIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface KBSearchConfig {
  stopwords: string[];
  synonyms: string[][];
}

export interface SavedReply {
  id: string;
  title: string;
  body: string;
  scope: SavedReplyScope;
  ownerUserId?: string;
  teamId?: string;
}

export interface CustomView {
  id: string;
  name: string;
  ownerUserId: string;
  filters: {
    statusId?: string;
    priorityId?: string;
    assignedToUserId?: string;
    teamId?: string;
    slaBreachedOnly?: boolean;
    search?: string;
  };
  sortBy: 'updated_desc' | 'created_desc' | 'priority_desc' | 'sla_asc';
}

export interface HelpDeskNotification {
  id: string;
  userId: string;
  ticketId?: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface CallLog {
  id: string;
  direction: CallDirection;
  callerNumber: string;
  calleeNumber: string;
  durationSeconds: number;
  status: CallStatus;
  ticketId?: string;
  customerId?: string;
  agentUserId?: string;
  notes?: string;
  createdAt: string;
}

export interface HelpDeskSettings {
  outgoingEmailEnabled: boolean;
  fromEmail: string;
  inboundWebhookSecret: string;
  callWebhookSecret: string;
  allowClientReopen: boolean;
  defaultTicketStatusId: string;
  reopenStatusId: string;
  kbSearchConfig: KBSearchConfig;
}

export interface HelpDeskStateSnapshot {
  statuses: TicketStatus[];
  priorities: TicketPriority[];
  types: TicketType[];
  templates: TicketTemplate[];
  teams: SupportTeam[];
  agents: SupportAgent[];
  assignmentRules: AssignmentRule[];
  holidayLists: HolidayList[];
  slas: SLAPolicy[];
  customers: HelpDeskCustomer[];
  tickets: HelpDeskTicket[];
  comments: TicketComment[];
  activities: TicketActivity[];
  kbCategories: KBCategory[];
  kbArticles: KBArticle[];
  savedReplies: SavedReply[];
  customViews: CustomView[];
  notifications: HelpDeskNotification[];
  callLogs: CallLog[];
  settings: HelpDeskSettings;
  nextTicketSeq: number;
}
