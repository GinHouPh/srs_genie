import {
  AssignmentRule,
  HelpDeskTicket,
  SupportAgent,
} from '../../types/helpdesk';

export interface AssignmentResult {
  assignedToUserId?: string;
  teamId?: string;
  matchedRuleId?: string;
}

/**
 * Evaluates enabled AssignmentRules in ascending priority order.
 * Only `Available` agents are eligible (DR-011).
 */
export function evaluateAssignmentRules(
  ticket: Pick<HelpDeskTicket, 'priorityId' | 'typeId' | 'teamId'>,
  rules: AssignmentRule[],
  agents: SupportAgent[],
  openTickets: HelpDeskTicket[]
): AssignmentResult {
  const eligibleAgents = agents.filter((a) => a.availability === 'Available');
  if (eligibleAgents.length === 0) return {};

  const sortedRules = [...rules]
    .filter((r) => r.enabled)
    .sort((a, b) => a.priority - b.priority);

  for (const rule of sortedRules) {
    const priorityMatch =
      rule.matchPriorityIds.length === 0 ||
      rule.matchPriorityIds.includes(ticket.priorityId);
    const typeMatch =
      rule.matchTypeIds.length === 0 ||
      (ticket.typeId ? rule.matchTypeIds.includes(ticket.typeId) : false);

    if (!priorityMatch || !typeMatch) continue;

    const pool = eligibleAgents.filter((a) => rule.agentIds.includes(a.userId));
    if (pool.length === 0) continue;

    let chosen: SupportAgent;
    if (rule.strategy === 'LoadBalance') {
      const counts = new Map<string, number>();
      for (const a of pool) counts.set(a.userId, 0);
      for (const t of openTickets) {
        if (t.statusCategory !== 'Resolved' && t.assignedToUserId && counts.has(t.assignedToUserId)) {
          counts.set(t.assignedToUserId, (counts.get(t.assignedToUserId) || 0) + 1);
        }
      }
      chosen = [...pool].sort(
        (a, b) => (counts.get(a.userId) || 0) - (counts.get(b.userId) || 0)
      )[0];
    } else {
      // RoundRobin
      const lastIdx = rule.lastAssignedAgentId
        ? pool.findIndex((a) => a.userId === rule.lastAssignedAgentId)
        : -1;
      chosen = pool[(lastIdx + 1) % pool.length];
    }

    return {
      assignedToUserId: chosen.userId,
      teamId: rule.teamId || ticket.teamId,
      matchedRuleId: rule.id,
    };
  }

  return {};
}
