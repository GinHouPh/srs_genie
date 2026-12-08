import { HelpDeskStateSnapshot } from '../../types/helpdesk';

export function createInitialHelpDeskSeed(): HelpDeskStateSnapshot {
  const now = new Date().toISOString();

  return {
    statuses: [
      { id: 'st-open', name: 'Open', statusCategory: 'Open', color: '#38bdf8', isDefaultOpen: true },
      { id: 'st-progress', name: 'In Progress', statusCategory: 'Open', color: '#a855f7' },
      { id: 'st-waiting', name: 'Waiting on Customer', statusCategory: 'Paused', color: '#f59e0b' },
      { id: 'st-hold', name: 'On Hold', statusCategory: 'Paused', color: '#64748b' },
      { id: 'st-resolved', name: 'Resolved', statusCategory: 'Resolved', color: '#22c55e', isDefaultReopen: false },
      { id: 'st-closed', name: 'Closed', statusCategory: 'Resolved', color: '#475569' }
    ],
    priorities: [
      { id: 'pri-low', name: 'Low', sortOrder: 1, color: '#64748b' },
      { id: 'pri-med', name: 'Medium', sortOrder: 2, color: '#38bdf8' },
      { id: 'pri-high', name: 'High', sortOrder: 3, color: '#f59e0b' },
      { id: 'pri-urgent', name: 'Urgent', sortOrder: 4, color: '#ef4444' }
    ],
    types: [
      { id: 'type-bug', name: 'Bug / Defect', description: 'Unexpected behavior or technical error' },
      { id: 'type-billing', name: 'Billing & Plan', description: 'Invoices, subscriptions, or license keys' },
      { id: 'type-feature', name: 'Feature Request', description: 'Product enhancement or custom workflow' },
      { id: 'type-question', name: 'How-To / Guidance', description: 'General usage or SRS spec questions' }
    ],
    templates: [
      {
        id: 'tpl-bug',
        name: 'Technical Issue Report',
        description: 'Capture environment & reproduction steps',
        defaultTypeId: 'type-bug',
        defaultPriorityId: 'pri-high',
        fields: [
          { key: 'environment', label: 'Environment', type: 'select', required: true, options: ['Production', 'Staging', 'Local Dev'] },
          { key: 'affectedModule', label: 'Affected Module', type: 'text', required: false }
        ]
      }
    ],
    teams: [
      { id: 'team-support', name: 'General Support', description: 'Frontline client & SRS Genie assistance', agentIds: ['admin-1'] },
      { id: 'team-billing', name: 'Billing & Licensing', description: 'Subscriptions, Cashfree & license keys', agentIds: ['admin-1'] }
    ],
    agents: [
      { userId: 'admin-1', name: 'Support Lead', email: 'support@srsgenie.local', availability: 'Available', teamIds: ['team-support', 'team-billing'] }
    ],
    assignmentRules: [
      {
        id: 'rule-urgent-rr',
        name: 'Urgent & High Priority Round Robin',
        enabled: true,
        priority: 1,
        strategy: 'RoundRobin',
        matchPriorityIds: ['pri-high', 'pri-urgent'],
        matchTypeIds: [],
        teamId: 'team-support',
        agentIds: ['admin-1']
      }
    ],
    holidayLists: [
      { id: 'hol-default', name: 'Standard Holidays', dates: [] }
    ],
    slas: [
      {
        id: 'sla-standard',
        name: 'Standard Business SLA',
        isDefault: true,
        enabled: true,
        holidayListId: 'hol-default',
        workingDays: [
          { dayOfWeek: 0, enabled: false, startTime: '09:00', endTime: '18:00' },
          { dayOfWeek: 1, enabled: true, startTime: '09:00', endTime: '18:00', breakStart: '13:00', breakEnd: '14:00' },
          { dayOfWeek: 2, enabled: true, startTime: '09:00', endTime: '18:00', breakStart: '13:00', breakEnd: '14:00' },
          { dayOfWeek: 3, enabled: true, startTime: '09:00', endTime: '18:00', breakStart: '13:00', breakEnd: '14:00' },
          { dayOfWeek: 4, enabled: true, startTime: '09:00', endTime: '18:00', breakStart: '13:00', breakEnd: '14:00' },
          { dayOfWeek: 5, enabled: true, startTime: '09:00', endTime: '18:00', breakStart: '13:00', breakEnd: '14:00' },
          { dayOfWeek: 6, enabled: false, startTime: '09:00', endTime: '18:00' }
        ],
        priorityTargets: [
          { priorityId: 'pri-urgent', responseMinutes: 60, resolutionMinutes: 240 },
          { priorityId: 'pri-high', responseMinutes: 120, resolutionMinutes: 480 },
          { priorityId: 'pri-med', responseMinutes: 240, resolutionMinutes: 1440 },
          { priorityId: 'pri-low', responseMinutes: 480, resolutionMinutes: 2880 }
        ]
      }
    ],
    customers: [],
    tickets: [],
    comments: [],
    activities: [],
    kbCategories: [
      { id: 'cat-general', name: 'General', slug: 'general', description: 'General help articles & fallback category', parentCategoryId: null, isPinned: false, pinOrder: 99, isSystemGeneral: true },
      { id: 'cat-getting-started', name: 'Getting Started', slug: 'getting-started', description: 'Onboarding, SRS wizard & spec exports', parentCategoryId: null, isPinned: true, pinOrder: 1 }
    ],
    kbArticles: [
      {
        id: 'art-welcome',
        title: 'How to Generate and Export Your SRS Package',
        slug: 'how-to-generate-and-export-srs-package',
        content: '## Quick Start\n\n1. Open **New Project** from your Dashboard.\n2. Complete the guided wizard or upload your brief.\n3. Export the full `.specs/` package as a ZIP archive.\n\nNeed help? Raise a support ticket anytime.',
        categoryId: 'cat-getting-started',
        authorId: 'admin-1',
        authorName: 'Support Lead',
        status: 'Published',
        access: 'Public',
        weight: 10,
        isPinned: true,
        pinOrder: 1,
        views: 42,
        helpfulCount: 12,
        notHelpfulCount: 0,
        votedUserIds: [],
        createdAt: now,
        updatedAt: now
      }
    ],
    savedReplies: [
      {
        id: 'sr-welcome',
        title: 'Acknowledge & Investigating',
        body: 'Hi {{customer_name}},\n\nThank you for reaching out regarding **{{ticket_id}}**. Our team is reviewing your request and will update you shortly.',
        scope: 'Team',
        teamId: 'team-support'
      }
    ],
    customViews: [],
    notifications: [],
    callLogs: [],
    settings: {
      outgoingEmailEnabled: false,
      fromEmail: 'support@srsgenie.local',
      inboundWebhookSecret: 'hd-inbound-dev-secret',
      callWebhookSecret: 'hd-call-dev-secret',
      allowClientReopen: true,
      defaultTicketStatusId: 'st-open',
      reopenStatusId: 'st-open',
      kbSearchConfig: {
        stopwords: ['the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'to', 'for', 'of', 'in'],
        synonyms: [
          ['invoice', 'bill', 'receipt', 'payment'],
          ['ticket', 'issue', 'request', 'bug'],
          ['password', 'login', 'auth', 'signin']
        ]
      }
    },
    nextTicketSeq: 1
  };
}
