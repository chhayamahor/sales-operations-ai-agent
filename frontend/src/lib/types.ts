export interface User {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
}

export interface GuidanceFlag {
  code: string;
  label: string;
  playbook: string;
}

export interface GuidanceConflict {
  summary: string;
  noteIds: string[];
  playbook: string;
}

export interface ScoreBreakdown {
  daysOverdue: number;
  daysPoints: number;
  stage: string;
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

export interface Guidance {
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
  latestNote: { code: string; topic: string; excerpt: string } | null;
  approvalState: "unstated" | "recorded" | "conflicted";
  scoreBreakdown: ScoreBreakdown | null;
  draft: GuidanceDraft | null;
  proposedFollowUpDate: string | null;
  proposedFollowUpDateLabel: string | null;
}

export interface QueueItem {
  id: string;
  code: string;
  customerName: string;
  stage: string;
  status: string;
  value: number | null;
  currency: string;
  valueLabel: string;
  followUpDate: string | null;
  followUpDateLabel: string | null;
  nextStep: string | null;
  owner: { id: string; name: string } | null;
  location: string | null;
  timing: string | null;
  needs: string | null;
  rank: number | null;
  headline: string;
  overdue: boolean;
  daysOverdue: number | null;
  missingFollowUpDate: boolean;
  unassigned: boolean;
  urgencyScore: number | null;
  valueUsedInScore: false;
  reasons: string[];
  flags: GuidanceFlag[];
  citations: { playbook: string[]; records: string[] };
  scoreBreakdown: ScoreBreakdown | null;
  conflicts: GuidanceConflict[];
}

export interface QueueResponse {
  queue: string;
  asOf: string;
  asOfLabel: string;
  referenceDate: string;
  valueUsedInScore: false;
  items: QueueItem[];
}

export interface NoteRecord {
  id: string;
  code: string;
  body: string;
  createdAt: string;
  createdAtLabel: string;
  author: { id: string; name: string };
}

export interface DraftRecord {
  id: string;
  body: string;
  nextStep: string;
  status: string;
  playbook: string[];
  warnings: string[];
  createdAt: string;
  author: { id: string; name: string };
  autoSend: false;
}

export interface ChangeRecord {
  id: string;
  opportunityCode: string;
  currentDate: string | null;
  currentDateLabel: string;
  proposedDate: string;
  proposedDateLabel: string;
  status: string;
  requestedBy: { id: string; name: string };
  createdAt: string;
  resolvedAt: string | null;
}

export interface AuditRecord {
  id: string;
  action: string;
  detail: string;
  createdAt: string;
  actor: { id: string; name: string } | null;
}

export interface OpportunityDetail {
  id: string;
  code: string;
  customerName: string;
  needs: string | null;
  location: string | null;
  timing: string | null;
  stage: string;
  status: string;
  value: number | null;
  currency: string;
  followUpDate: string | null;
  nextStep: string | null;
  owner: { id: string; name: string; email: string } | null;
  notes: NoteRecord[];
  drafts: DraftRecord[];
  changes: ChangeRecord[];
  auditLogs: AuditRecord[];
  guidance: Guidance;
  referenceDate: string;
}

export interface PlaybookDocument {
  title: string;
  subtitle: string;
  referenceDate: string;
  asOf: string;
  sections: { id: string; title: string; body: string }[];
  dictionary: Record<string, string>;
}

export const STAGE_LABEL: Record<string, string> = {
  new_enquiry: "New enquiry",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  closed_won: "Closed won",
  closed_lost: "Closed lost",
};

export const QUEUES = [
  { id: "overdue", label: "Open follow-ups", hint: "Overdue before 11 Dec 2026" },
  { id: "first_contact", label: "First contact", hint: "New enquiries" },
  { id: "qualified", label: "Qualified", hint: "Review the next step" },
  { id: "commercial", label: "Proposals", hint: "Proposals and negotiations" },
  { id: "missing_date", label: "Missing dates", hint: "Flagged for review" },
  { id: "unassigned", label: "Unassigned", hint: "Needs an owner" },
  { id: "all", label: "All records", hint: "Closed records stay visible" },
] as const;
