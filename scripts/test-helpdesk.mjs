#!/usr/bin/env node
/**
 * HelpDesk Module Automated Unit & Integration Tests
 * Bundles pure TS services via Vite's esbuild and verifies DR-001..DR-019.
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import { pathToFileURL } from 'url';
import * as esbuild from 'esbuild';

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    console.log(`  ✓ ${msg}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${msg}`);
    failed++;
  }
}

function assertThrows(fn, msg) {
  try {
    fn();
    console.error(`  ✗ FAIL (expected throw): ${msg}`);
    failed++;
  } catch {
    console.log(`  ✓ ${msg}`);
    passed++;
  }
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hd-test-'));
const outFile = path.join(tmpDir, 'bundle.mjs');

await esbuild.build({
  stdin: {
    contents: `
      export { helpdeskStore } from './services/helpdesk/helpdeskStore.ts';
      export { addBusinessMinutes, calcElapsedBusinessSeconds, isWithinWorkingHours } from './services/helpdesk/slaCalculator.ts';
      export { evaluateAssignmentRules } from './services/helpdesk/assignmentEngine.ts';
      export { searchKBArticles } from './services/helpdesk/kbSearch.ts';
    `,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: outFile,
});

const mod = await import(pathToFileURL(outFile).href);
const { helpdeskStore, addBusinessMinutes, isWithinWorkingHours, evaluateAssignmentRules, searchKBArticles } = mod;

const clientA = { id: 'cli-a', name: 'Alice', email: 'alice@a.com', role: 'client', tenantId: 'ten-a' };
const clientB = { id: 'cli-b', name: 'Bob', email: 'bob@b.com', role: 'client', tenantId: 'ten-b' };
const agent1 = { id: 'admin-1', name: 'Support Lead', email: 'support@srsgenie.local', role: 'admin' };

console.log('\n[1. Tenant Isolation & Internal Note Privacy (DR-001, DR-002, DR-009)]');
helpdeskStore.resetForTesting();
const tA = helpdeskStore.createTicket({ subject: 'Tenant A Issue', description: 'Help needed', priorityId: 'pri-high' }, clientA);
const tB = helpdeskStore.createTicket({ subject: 'Tenant B Issue', description: 'Other tenant', priorityId: 'pri-low' }, clientB);

assert(helpdeskStore.listTickets(clientA).length === 1, 'Client A sees only Tenant A tickets');
assert(helpdeskStore.getTicketDetail(tB.id, clientA) === null, 'Client A cannot access Tenant B ticket detail');
assert(helpdeskStore.listTickets(agent1).length === 2, 'Agent sees all tenant tickets');

helpdeskStore.addComment(tA.id, 'Secret agent note', { isInternal: true }, agent1);
let detailAfterInternal = helpdeskStore.getTicketDetail(tA.id, agent1);
assert(!detailAfterInternal.ticket.firstRespondedOn, 'Internal note does NOT stamp firstRespondedOn (DR-009)');
assert(helpdeskStore.getTicketDetail(tA.id, clientA).comments.length === 0, 'Client A cannot see internal note (DR-002)');
assertThrows(() => helpdeskStore.addComment(tA.id, 'Hack', { isInternal: true }, clientA), 'Client blocked from creating internal note');

helpdeskStore.addComment(tA.id, 'Public agent reply', { isInternal: false }, agent1);
detailAfterInternal = helpdeskStore.getTicketDetail(tA.id, agent1);
assert(Boolean(detailAfterInternal.ticket.firstRespondedOn), 'First public agent reply stamps firstRespondedOn');
assert(helpdeskStore.getTicketDetail(tA.id, clientA).comments.length === 1, 'Client A sees public reply');

console.log('\n[2. SLA Working Hours, Breaks & Holidays (DR-006, DR-007)]');
const sla = helpdeskStore.getState().slas[0];
// Friday 2026-12-11 17:30 + 120 mins -> 30 mins Friday (17:30-18:00) + 90 mins Monday 2026-12-14 (09:00-10:30)
const fri1730 = new Date(2026, 11, 11, 17, 30, 0);
const due = addBusinessMinutes(fri1730, 120, sla);
assert(due.getDay() === 1 && due.getHours() === 10 && due.getMinutes() === 30, 'SLA skips weekend to Monday 10:30');
// During lunch break 13:15
const lunch = new Date(2026, 11, 11, 13, 15, 0);
assert(!isWithinWorkingHours(lunch, sla), 'Lunch break 13:15 is outside working hours');

console.log('\n[3. Assignment Engine (DR-011, DR-012)]');
const rr = evaluateAssignmentRules(
  { priorityId: 'pri-urgent' },
  [{ id: 'r1', name: 'RR', enabled: true, priority: 1, strategy: 'RoundRobin', matchPriorityIds: ['pri-urgent'], matchTypeIds: [], agentIds: ['a1', 'a2'], lastAssignedAgentId: 'a1' }],
  [
    { userId: 'a1', name: 'A1', email: 'a1@x', availability: 'Available', teamIds: [] },
    { userId: 'a2', name: 'A2', email: 'a2@x', availability: 'Available', teamIds: [] },
  ],
  []
);
assert(rr.assignedToUserId === 'a2', 'RoundRobin advances from a1 to a2');

console.log('\n[4. Knowledge Base Rules & Search (DR-014..DR-019)]');
assertThrows(() => helpdeskStore.deleteKBCategory('cat-general', agent1), 'General category cannot be deleted');
const parentCat = helpdeskStore.saveKBCategory({ name: 'Billing', slug: 'billing', parentCategoryId: null, isPinned: true, pinOrder: 1 }, agent1);
const subCat = helpdeskStore.saveKBCategory({ name: 'Invoices', slug: 'invoices', parentCategoryId: parentCat.id, isPinned: false, pinOrder: 2 }, agent1);
assertThrows(() => helpdeskStore.saveKBCategory({ name: 'Too Deep', slug: 'too-deep', parentCategoryId: subCat.id, isPinned: false, pinOrder: 3 }, agent1), '2nd-level subcategory rejected (DR-014)');

const privArt = helpdeskStore.saveKBArticle({ title: 'Internal Runbook', content: 'Agent secret', access: 'Private', status: 'Published', categoryId: parentCat.id }, agent1);
assert(!helpdeskStore.listKBArticles(clientA).some((a) => a.id === privArt.id), 'Client cannot see Private KB article');
assert(helpdeskStore.listKBArticles(agent1).some((a) => a.id === privArt.id), 'Agent can see Private KB article');

const pubArt = helpdeskStore.saveKBArticle({ title: 'Understanding Your Invoice', content: 'How to download GST receipts.', access: 'Public', status: 'Published', isPinned: true, categoryId: subCat.id }, agent1);
const synResults = searchKBArticles('bill', [pubArt], helpdeskStore.getState().settings.kbSearchConfig);
assert(synResults.length === 1 && synResults[0].id === pubArt.id, 'Synonym search ("bill" -> "Invoice") matches article');

const archived = helpdeskStore.saveKBArticle({ ...pubArt, status: 'Archived' }, agent1);
assert(archived.categoryId === null && archived.isPinned === false, 'Archiving clears categoryId and unpins (DR-019)');

console.log('\n[5. Ticket Merge Validation (US-008)]');
assertThrows(() => helpdeskStore.mergeTickets(tA.id, tA.id, agent1), 'Cannot merge ticket into itself');
helpdeskStore.mergeTickets(tA.id, tB.id, agent1);
assert(helpdeskStore.getTicketDetail(tB.id, agent1).ticket.statusCategory === 'Resolved', 'Merged secondary ticket becomes Resolved');

fs.rmSync(tmpDir, { recursive: true, force: true });

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
