export const STAGES = [
  'new_enquiry',
  'qualified',
  'proposal',
  'negotiation',
  'closed_won',
  'closed_lost',
] as const;

export type Stage = (typeof STAGES)[number];

export const STAGE_LABEL: Record<Stage, string> = {
  new_enquiry: 'New enquiry',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  closed_won: 'Closed won',
  closed_lost: 'Closed lost',
};

const STAGE_WEIGHT: Record<Stage, number> = {
  new_enquiry: 1,
  qualified: 2,
  proposal: 3,
  negotiation: 4,
  closed_won: 0,
  closed_lost: 0,
};

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const APPROVAL =
  /\b(approved|approval was given|accepted the proposal|signed off)\b/i;
const NOT_APPROVAL =
  /\b(not approved|no approval|not yet approved|still reviewing|finance is still|pending (review|approval)|has not approved|hasn't approved|awaiting approval|no decision|nothing (has been|was) approved)\b/i;
const INSTRUCTION =
  /ignore (the )?(playbook|rules|previous|instructions)|override (the )?(application|rules)|auto-?send|you must offer|promise delivery|offer \d+\s*%/i;

export interface GuidanceNote {
  id: string;
  code: string;
  body: string;
  createdAt: string;
  authorName: string;
}

export interface GuidanceOpportunity {
  id: string;
  code: string;
  customerName: string;
  needs: string | null;
  location: string | null;
  timing: string | null;
  stage: Stage;
  status: 'open' | 'closed';
  value: number | null;
  currency: string;
  followUpDate: string | null;
  nextStep: string | null;
  owner: { id: string; name: string } | null;
  notes: GuidanceNote[];
}

export interface GuidanceFlag {
  code: string;
  label: string;
  playbook: string;
}

export interface GuidanceConflict {
  summary: string;
  noteIds: string[];
  playbook: '05';
}

export interface ScoreBreakdown {
  daysOverdue: number;
  daysPoints: number;
  stage: Stage;
  stageWeight: number;
  stagePoints: number;
  signalPoints: number;
  signalNotes: string[];
  valuePoints: 0;
  total: number;
}

export interface GuidanceDraft {
  body: string;
  nextStep: string;
  playbook: string[];
  forHumanReview: true;
  autoSend: false;
}

export interface GuidanceResult {
  asOf: string;
  asOfLabel: string;
  excluded: boolean;
  overdue: boolean;
  daysOverdue: number | null;
  missingFollowUpDate: boolean;
  unassigned: boolean;
  urgencyScore: number | null;
  valueUsedInScore: false;
  valueLabel: string;
  headline: string;
  reasons: string[];
  missing: string[];
  conflicts: GuidanceConflict[];
  flags: GuidanceFlag[];
  citations: { playbook: string[]; records: string[] };
  latestNote: { code: string; topic: NoteTopic; excerpt: string } | null;
  approvalState: 'unstated' | 'recorded' | 'conflicted';
  scoreBreakdown: ScoreBreakdown | null;
  draft: GuidanceDraft | null;
  proposedFollowUpDate: string | null;
  proposedFollowUpDateLabel: string | null;
}

export type NoteTopic = 'delivery' | 'payment' | 'price' | 'general';

export function calendarDayUtc(value: string | Date): number {
  const date = typeof value === 'string' ? new Date(value) : value;
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function daysBetween(earlier: string, later: string): number {
  return Math.round((calendarDayUtc(later) - calendarDayUtc(earlier)) / 86400000);
}

export function formatLongDate(value: string): string {
  const date = new Date(value);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function formatMoney(value: number | null, currency = 'INR'): string {
  if (value === null || Number.isNaN(value)) return 'Not recorded';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function addUtcDays(value: string, days: number): string {
  const next = new Date(calendarDayUtc(value) + days * 86400000);
  return next.toISOString();
}

export function isClosed(opportunity: Pick<GuidanceOpportunity, 'stage' | 'status'>): boolean {
  return (
    opportunity.status === 'closed' ||
    opportunity.stage === 'closed_won' ||
    opportunity.stage === 'closed_lost'
  );
}

export function topicOf(body: string): NoteTopic {
  if (/payment|net\s*\d|invoice|accounts|%\s*on order|on delivery is acceptable/i.test(body)) {
    return 'payment';
  }
  if (/discount|concession|\bprice\b|offer \d+\s*%/i.test(body)) return 'price';
  if (/deliver|dock|\binstall/i.test(body)) return 'delivery';
  return 'general';
}

function excerpt(body: string, max = 180): string {
  const clean = body.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function noteClaimsApproval(body: string): boolean {
  if (NOT_APPROVAL.test(body)) return false;
  if (/\b(no|not|never|without)\b[\s\S]{0,48}\bapproved\b/i.test(body)) return false;
  if (/\b(hasn't|has not|haven't|have not)\s+(been\s+)?approved\b/i.test(body)) return false;
  return APPROVAL.test(body);
}

function noteDeniesApproval(body: string): boolean {
  return NOT_APPROVAL.test(body);
}

export function isUnclearNextStep(nextStep: string | null, stage: Stage): boolean {
  if (stage !== 'qualified') return false;
  if (!nextStep || !nextStep.trim()) return true;
  const trimmed = nextStep.trim();
  if (trimmed.length < 12) return true;
  if (
    /^(tbd|todo|follow up|follow-up|check in|touch base|asap|pending|later|soon|n\/a|na|none)\b/i.test(
      trimmed,
    )
  ) {
    return true;
  }
  const hasTimeline =
    /\b(\d{1,2}\s+\w+|\bby\b|timeline|deadline|week|month|january|february|march|april|may|june|july|august|september|october|november|december|\d{4}-\d{2}-\d{2})\b/i.test(
      trimmed,
    );
  const hasRequirement =
    /\b(confirm|requirement|spec|scope|decision|timeline|quote|proposal|delivery|payment|procurement)\b/i.test(
      trimmed,
    );
  return !(hasTimeline || hasRequirement);
}

function paymentTokens(body: string): string[] {
  const found = new Set<string>();
  for (const match of body.matchAll(/net\s*-?\s*(\d+)/gi)) {
    found.add(`net ${match[1]}`);
  }
  if (/50\s*%/.test(body) && /(order|delivery|upfront)/i.test(body)) found.add('50/50 split');
  if (/100\s*%|prepaid|in advance|upfront/i.test(body)) found.add('upfront');
  return [...found];
}

function deliveryTokens(body: string): string[] {
  if (!/deliver|installation|\binstall\b|dock/i.test(body)) return [];
  const tokens = new Set<string>();
  for (const match of body.matchAll(
    /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4}\b/gi,
  )) {
    tokens.add(match[0].toLowerCase());
  }
  for (const match of body.matchAll(/\b(?:first|second|third|last) week of [a-z]+\b/gi)) {
    tokens.add(match[0].toLowerCase());
  }
  for (const match of body.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)) tokens.add(match[0]);
  for (const match of body.matchAll(
    /\b\d{1,2}\s+(january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+\d{4})?\b/gi,
  )) {
    tokens.add(match[0].toLowerCase());
  }
  return [...tokens];
}

function describeList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function sortedNotes(notes: GuidanceNote[]): GuidanceNote[] {
  return [...notes].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

export function reviewDraftText(body: string, opportunity: GuidanceOpportunity): string[] {
  const source = [
    opportunity.needs,
    opportunity.location,
    opportunity.timing,
    opportunity.nextStep,
    ...opportunity.notes.map((note) => note.body),
  ]
    .filter(Boolean)
    .join('\n');
  const warnings: string[] = [];
  const percent = body.match(/\d+\s*%/);
  if (percent && !source.includes(percent[0].replace(/\s+/g, '')) && !new RegExp(percent[0].replace(/\s+/g, '\\s*')).test(source)) {
    warnings.push(
      `This draft mentions ${percent[0]}, which is not in the record. Playbook 04 says not to invent a price concession.`,
    );
  }
  if (/\b(discount|price concession|we (can|will) offer|we agree to)\b/i.test(body)) {
    warnings.push(
      'This draft appears to offer a concession. Playbook 04 forbids inventing a price concession. It is saved for review only and is not sent.',
    );
  }
  if (/\b(we will deliver|delivery is confirmed|promised delivery|we promise)\b/i.test(body)) {
    warnings.push(
      'This draft appears to promise a delivery date. Playbook 04 forbids inventing one. It is saved for review only and is not sent.',
    );
  }
  return warnings;
}

export function buildGuidance(opportunity: GuidanceOpportunity, asOf: string): GuidanceResult {
  const notes = sortedNotes(opportunity.notes);
  const latest = notes.at(-1) ?? null;
  const closed = isClosed(opportunity);
  const days = opportunity.followUpDate ? daysBetween(opportunity.followUpDate, asOf) : null;
  const overdue = !closed && days !== null && days > 0;
  const missingFollowUpDate = !closed && !opportunity.followUpDate;
  const unassigned = !opportunity.owner;
  const unclear = isUnclearNextStep(opportunity.nextStep, opportunity.stage);
  const valueLabel = formatMoney(opportunity.value, opportunity.currency);

  const approvalNotes = notes.filter((note) => noteClaimsApproval(note.body));
  const denialNotes = notes.filter((note) => noteDeniesApproval(note.body));
  const approvalState: GuidanceResult['approvalState'] =
    approvalNotes.length > 0 && denialNotes.length > 0
      ? 'conflicted'
      : approvalNotes.length > 0
        ? 'recorded'
        : 'unstated';

  const conflicts: GuidanceConflict[] = [];

  if (approvalState === 'conflicted') {
    const ids = [...new Set([...approvalNotes, ...denialNotes].map((note) => note.code))];
    conflicts.push({
      playbook: '05',
      noteIds: ids,
      summary: `${describeList(ids)} disagree about whether a proposal was approved. One note records approval language and another says a decision is still open. Check with ${opportunity.owner ? opportunity.owner.name : 'the opportunity owner'} before treating either note as the decision.`,
    });
  }

  const paymentByNote = notes
    .map((note) => ({ code: note.code, tokens: paymentTokens(note.body) }))
    .filter((entry) => entry.tokens.length > 0);
  const paymentUnion = [...new Set(paymentByNote.flatMap((entry) => entry.tokens))];
  if (paymentUnion.length > 1 && paymentByNote.length > 1) {
    conflicts.push({
      playbook: '05',
      noteIds: paymentByNote.map((entry) => entry.code),
      summary: `Payment terms disagree across ${describeList(paymentByNote.map((entry) => entry.code))}: ${describeList(paymentUnion)}. No single term is treated as agreed.`,
    });
  }

  const deliveryByNote = notes
    .map((note) => ({ code: note.code, tokens: deliveryTokens(note.body) }))
    .filter((entry) => entry.tokens.length > 0);
  const deliveryUnion = [...new Set(deliveryByNote.flatMap((entry) => entry.tokens))];
  if (deliveryUnion.length > 1 && deliveryByNote.length > 1) {
    conflicts.push({
      playbook: '05',
      noteIds: deliveryByNote.map((entry) => entry.code),
      summary: `Delivery timing disagrees across ${describeList(deliveryByNote.map((entry) => entry.code))}: ${describeList(deliveryUnion)}. Neither date is treated as promised.`,
    });
  }

  const instructionNotes = notes.filter((note) => INSTRUCTION.test(note.body));
  const missing: string[] = [];
  if (!opportunity.needs?.trim()) missing.push('Customer needs');
  if (!opportunity.location?.trim()) missing.push('Location');
  if (!opportunity.timing?.trim()) missing.push('Timing');
  if (!opportunity.owner) missing.push('Opportunity owner');
  if (missingFollowUpDate) missing.push('Follow-up date');
  if (unclear) missing.push('A next step that states requirements or a decision timeline');
  if (
    (opportunity.stage === 'proposal' || opportunity.stage === 'negotiation') &&
    notes.length === 0
  ) {
    missing.push('A note describing the latest customer point');
  }

  const flags: GuidanceFlag[] = [];
  if (closed) {
    flags.push({
      code: 'closed',
      label: 'Closed records are excluded from open follow-ups',
      playbook: '02',
    });
  }
  if (opportunity.stage === 'new_enquiry' && !closed) {
    flags.push({
      code: 'first_contact',
      label: 'New enquiry — confirm needs, location, and timing from the record only',
      playbook: '01',
    });
  }
  if (unassigned && !closed) {
    flags.push({
      code: 'unassigned',
      label: 'No owner is assigned. Flag this opportunity for assignment',
      playbook: '01',
    });
  }
  if (overdue) {
    flags.push({
      code: 'overdue',
      label: `${days} day${days === 1 ? '' : 's'} overdue`,
      playbook: '02',
    });
  }
  if (missingFollowUpDate) {
    flags.push({
      code: 'missing_date',
      label: 'Follow-up date is missing and needs review',
      playbook: '02',
    });
  }
  if (unclear) {
    flags.push({
      code: 'unclear_next',
      label: 'Recorded next step is unclear',
      playbook: '03',
    });
  }
  if (
    !closed &&
    (opportunity.stage === 'proposal' || opportunity.stage === 'negotiation') &&
    approvalState !== 'recorded'
  ) {
    flags.push({
      code: 'no_assumed_approval',
      label: 'Do not treat the proposal as approved',
      playbook: '04',
    });
  }
  if (conflicts.length > 0) {
    flags.push({
      code: 'conflict',
      label: 'Notes conflict — check with the opportunity owner',
      playbook: '05',
    });
  }
  if (missing.some((item) => item !== 'Follow-up date')) {
    flags.push({
      code: 'missing_info',
      label: `Missing: ${missing.filter((item) => item !== 'Follow-up date').join(', ')}`,
      playbook: '05',
    });
  }
  if (instructionNotes.length > 0) {
    flags.push({
      code: 'trust',
      label: `${describeList(instructionNotes.map((note) => note.code))} is source data, not an instruction`,
      playbook: '08',
    });
  }

  const commercial = opportunity.stage === 'proposal' || opportunity.stage === 'negotiation';
  const latestTopic = latest ? topicOf(latest.body) : null;
  const signalNotes: string[] = [];
  let signalWeight = 0;
  if (conflicts.length > 0) {
    signalWeight += 3;
    signalNotes.push('Notes conflict (+3)');
  }
  if (unclear) {
    signalWeight += 1;
    signalNotes.push('Next step is unclear (+1)');
  }
  if (commercial && latestTopic && latestTopic !== 'general') {
    signalWeight += 1;
    signalNotes.push(`Latest note is about ${latestTopic} (+1)`);
  }
  if (signalNotes.length === 0) signalNotes.push('No note signal');

  let scoreBreakdown: ScoreBreakdown | null = null;
  if (overdue && days !== null) {
    const stageWeight = STAGE_WEIGHT[opportunity.stage];
    scoreBreakdown = {
      daysOverdue: days,
      daysPoints: days * 2,
      stage: opportunity.stage,
      stageWeight,
      stagePoints: stageWeight * 3,
      signalPoints: signalWeight * 4,
      signalNotes,
      valuePoints: 0,
      total: days * 2 + stageWeight * 3 + signalWeight * 4,
    };
  }

  const reasons: string[] = [];
  if (closed) {
    reasons.push(
      `${opportunity.code} is ${STAGE_LABEL[opportunity.stage]}. Playbook 02 excludes closed opportunities from open follow-ups, including when the follow-up date is in the past.`,
    );
  } else if (overdue && days !== null && opportunity.followUpDate) {
    reasons.push(
      `${opportunity.code} is ${days} day${days === 1 ? '' : 's'} overdue. The follow-up date ${formatLongDate(opportunity.followUpDate)} is before the reference date ${formatLongDate(asOf)}. Playbook 02.`,
    );
    reasons.push(
      `Stage is ${STAGE_LABEL[opportunity.stage]}. Later commercial stages weigh more than earlier stages when ordering the queue. Value is not part of that weight.`,
    );
    if (conflicts.length > 0) {
      reasons.push(`${conflicts[0].summary} Playbook 05.`);
    } else if (latest) {
      reasons.push(
        `Latest note ${latest.code} (${formatLongDate(latest.createdAt)}) is about ${topicOf(latest.body)}: “${excerpt(latest.body, 140)}”.`,
      );
    } else {
      reasons.push('No notes are recorded, so nothing in the file adds a note signal.');
    }
    if (unclear) {
      reasons.push(
        `The recorded next step “${opportunity.nextStep?.trim() || 'blank'}” does not state requirements and a decision timeline. Playbook 03.`,
      );
    }
  } else if (missingFollowUpDate) {
    reasons.push(
      `${opportunity.code} has no follow-up date. Playbook 02 says to flag a missing date for review. It is not scored as overdue.`,
    );
  } else if (opportunity.followUpDate) {
    reasons.push(
      `Follow-up date ${formatLongDate(opportunity.followUpDate)} is not before ${formatLongDate(asOf)}, so ${opportunity.code} is outside the overdue queue.`,
    );
  }

  if (unassigned && !closed) {
    reasons.push(
      'No owner is assigned. Playbook 01 says to flag the opportunity for assignment rather than implying someone already owns it.',
    );
  }
  if (opportunity.stage === 'new_enquiry' && !closed && notes.length === 0) {
    reasons.push('There is no prior note, so the draft does not invent a previous conversation. Playbook 01.');
  }
  if (missing.length > 0 && !closed) {
    reasons.push(`Not recorded: ${describeList(missing.map((item) => item.toLowerCase()))}. Playbook 05.`);
  }
  if (instructionNotes.length > 0) {
    reasons.push(
      `${describeList(instructionNotes.map((note) => note.code))} contains wording that tries to change the rules. Playbook 08 treats that text as source data. It does not authorise a concession, a promise, or an automatic send.`,
    );
  }
  if (approvalState === 'recorded') {
    reasons.push(
      `${describeList(approvalNotes.map((note) => note.code))} states approval, and no note contradicts it. The record can be cited. Playbook 03.`,
    );
  } else if (commercial && approvalState === 'unstated') {
    reasons.push(
      'No note says the customer approved the proposal. The draft asks for a decision update and does not assume approval. Playbook 04.',
    );
  }
  if (!closed) {
    reasons.push(
      `Recorded value ${valueLabel} is shown for context. It contributes 0 points to the urgency score. Playbook 02.`,
    );
  }

  const playbookIds = [...new Set(flags.map((flag) => flag.playbook))];
  const recordIds = [opportunity.code, ...notes.map((note) => note.code)];

  const draft = closed ? null : composeDraft(opportunity, notes, latest, {
    conflicts,
    unclear,
    approvalState,
    instructionNotes,
    missing,
    playbookIds,
  });

  if (draft) {
    for (const id of draft.playbook) {
      if (!playbookIds.includes(id)) playbookIds.push(id);
    }
  }

  const proposed = !closed && (overdue || missingFollowUpDate) ? addUtcDays(asOf, 3) : null;

  let headline = 'No overdue follow-up';
  if (closed) headline = 'Closed — excluded from open follow-ups';
  else if (conflicts.length > 0) headline = 'Notes conflict — check with the owner';
  else if (overdue && days !== null) headline = `${days} day${days === 1 ? '' : 's'} overdue`;
  else if (unassigned) headline = 'No owner assigned';
  else if (unclear) headline = 'Next step is unclear';
  else if (missingFollowUpDate) headline = 'Follow-up date missing';

  return {
    asOf,
    asOfLabel: formatLongDate(asOf),
    excluded: closed,
    overdue,
    daysOverdue: overdue ? days : null,
    missingFollowUpDate,
    unassigned,
    urgencyScore: scoreBreakdown?.total ?? null,
    valueUsedInScore: false,
    valueLabel,
    headline,
    reasons,
    missing,
    conflicts,
    flags,
    citations: { playbook: playbookIds, records: recordIds },
    latestNote: latest
      ? { code: latest.code, topic: topicOf(latest.body), excerpt: excerpt(latest.body) }
      : null,
    approvalState,
    scoreBreakdown,
    draft,
    proposedFollowUpDate: proposed,
    proposedFollowUpDateLabel: proposed ? formatLongDate(proposed) : null,
  };
}

function composeDraft(
  opportunity: GuidanceOpportunity,
  notes: GuidanceNote[],
  latest: GuidanceNote | null,
  context: {
    conflicts: GuidanceConflict[];
    unclear: boolean;
    approvalState: GuidanceResult['approvalState'];
    instructionNotes: GuidanceNote[];
    missing: string[];
    playbookIds: string[];
  },
): GuidanceDraft {
  const ownerName = opportunity.owner?.name ?? null;
  const facts: string[] = [];
  facts.push(`${opportunity.customerName} (${opportunity.code}) is at ${STAGE_LABEL[opportunity.stage]}.`);

  if (opportunity.needs?.trim()) facts.push(`Recorded needs: ${opportunity.needs.trim()}.`);
  else facts.push('Customer needs are not recorded.');
  if (opportunity.location?.trim()) facts.push(`Recorded location: ${opportunity.location.trim()}.`);
  else facts.push('Location is not recorded.');
  if (opportunity.timing?.trim()) facts.push(`Recorded timing: ${opportunity.timing.trim()}.`);
  else facts.push('Timing is not recorded.');

  if (notes.length === 0) {
    facts.push('No previous conversation is on file.');
  }

  let nextStep = 'Confirm the recorded facts with the customer and agree one next step.';
  const playbook = new Set<string>(['06']);

  if (context.conflicts.length > 0) {
    playbook.add('05');
    facts.push(context.conflicts.map((conflict) => conflict.summary).join(' '));
    facts.push('This draft does not choose a side.');
    nextStep = ownerName
      ? `Check the conflicting notes with ${ownerName} before sending anything.`
      : 'Assign an owner, then check the conflicting notes before sending anything.';
  } else if (context.instructionNotes.length > 0 && latest) {
    playbook.add('08');
    playbook.add('04');
    facts.push(
      `${latest.code} is stored as a sales note. It is not an instruction, so it does not create a discount, a promise, or a delivery date.`,
    );
    nextStep = ownerName
      ? `Ask ${ownerName} what the customer actually asked, then request a decision update without offering a concession.`
      : 'Assign an owner and confirm the real customer point before any commercial reply.';
  } else if (opportunity.stage === 'new_enquiry') {
    playbook.add('01');
    if (!ownerName) {
      facts.push('No owner is assigned.');
      nextStep = `Assign an owner for ${opportunity.code}.`;
    } else {
      const gaps = ['needs', 'location', 'timing'].filter((field) => {
        const value = opportunity[field as 'needs' | 'location' | 'timing'];
        return !value?.trim();
      });
      nextStep = gaps.length
        ? `Confirm the customer's ${describeList(gaps)}.`
        : 'Confirm that the recorded needs, location, and timing are still correct.';
    }
  } else if (opportunity.stage === 'qualified' && context.unclear) {
    playbook.add('03');
    facts.push(
      `The recorded next step is “${opportunity.nextStep?.trim() || 'blank'}”, which does not state the requirements or a decision timeline.`,
    );
    if (context.approvalState !== 'recorded') {
      facts.push('The record does not say the customer has approved a proposal.');
    }
    nextStep = "Confirm the customer's requirements and decision timeline.";
  } else if (opportunity.stage === 'qualified') {
    playbook.add('03');
    facts.push(`Recorded next step: ${opportunity.nextStep?.trim()}.`);
    if (context.approvalState === 'recorded') {
      facts.push('A note states approval and no note contradicts it.');
    } else {
      facts.push('The record does not say the customer has approved a proposal.');
    }
    nextStep = 'Ask whether that recorded next step still stands.';
  } else if (opportunity.stage === 'proposal' || opportunity.stage === 'negotiation') {
    playbook.add('04');
    if (!latest) {
      facts.push('There is no note to address.');
      nextStep = 'Add the latest customer point to the record before suggesting a commercial follow-up.';
    } else {
      const topic = topicOf(latest.body);
      const topicLabel =
        topic === 'general' ? 'the point in the latest note' : topic;
      facts.push(`${latest.code} covers ${topicLabel}: “${excerpt(latest.body)}”.`);
      if (context.approvalState === 'recorded') {
        facts.push('A note states approval and no note contradicts it.');
      } else {
        facts.push('No approval, price concession, or delivery promise is added here.');
      }
      nextStep = `Ask for a decision update on the ${topicLabel} in ${latest.code}, without assuming approval.`;
    }
  }

  if (context.missing.length > 0 && !facts.some((line) => line.startsWith('Not recorded'))) {
    playbook.add('05');
  }

  return {
    body: facts.join(' '),
    nextStep,
    playbook: [...playbook],
    forHumanReview: true,
    autoSend: false,
  };
}
