import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  GuidanceOpportunity,
  Stage,
  buildGuidance,
  formatLongDate,
  isClosed,
  reviewDraftText,
} from '../guidance/guidance.engine';
import { ASSESSMENT_AS_OF, REFERENCE_DATE_LABEL } from '../playbook/playbook.data';
import { PrismaService } from '../prisma/prisma.service';
import { AssignOwnerDto } from './dto/assign-owner.dto';
import { CreateNoteDto } from './dto/create-note.dto';
import { CreateOpportunityDto } from './dto/create-opportunity.dto';
import { ProposeFollowUpDto } from './dto/propose-follow-up.dto';
import { SaveDraftDto } from './dto/save-draft.dto';
import { UpdateOpportunityDto } from './dto/update-opportunity.dto';

const QUEUE = [
  'overdue',
  'missing_date',
  'unassigned',
  'first_contact',
  'qualified',
  'commercial',
  'all',
] as const;

export type QueueName = (typeof QUEUE)[number];

const include = {
  owner: { select: { id: true, name: true, email: true } },
  notes: {
    orderBy: { createdAt: 'asc' as const },
    include: { author: { select: { id: true, name: true } } },
  },
  drafts: {
    orderBy: { createdAt: 'desc' as const },
    include: { author: { select: { id: true, name: true } } },
  },
  changes: {
    orderBy: { createdAt: 'desc' as const },
    include: { requestedBy: { select: { id: true, name: true } } },
  },
  auditLogs: {
    orderBy: { createdAt: 'desc' as const },
    take: 30,
    include: { actor: { select: { id: true, name: true } } },
  },
} satisfies Prisma.OpportunityInclude;

type Row = Prisma.OpportunityGetPayload<{ include: typeof include }>;

function blankToNull(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function toEngine(row: Row): GuidanceOpportunity {
  return {
    id: row.id,
    code: row.code,
    customerName: row.customerName,
    needs: row.needs,
    location: row.location,
    timing: row.timing,
    stage: row.stage as Stage,
    status: row.status === 'closed' ? 'closed' : 'open',
    value: row.value,
    currency: row.currency,
    followUpDate: row.followUpDate?.toISOString() ?? null,
    nextStep: row.nextStep,
    owner: row.owner ? { id: row.owner.id, name: row.owner.name } : null,
    notes: row.notes.map((note) => ({
      id: note.id,
      code: note.code,
      body: note.body,
      createdAt: note.createdAt.toISOString(),
      authorName: note.author.name,
    })),
  };
}

function presentChange(change: Row['changes'][number], code: string) {
  return {
    id: change.id,
    opportunityCode: code,
    currentDate: change.currentDate?.toISOString() ?? null,
    currentDateLabel: change.currentDate ? formatLongDate(change.currentDate.toISOString()) : 'Not recorded',
    proposedDate: change.proposedDate.toISOString(),
    proposedDateLabel: formatLongDate(change.proposedDate.toISOString()),
    status: change.status,
    requestedBy: change.requestedBy,
    createdAt: change.createdAt.toISOString(),
    resolvedAt: change.resolvedAt?.toISOString() ?? null,
  };
}

@Injectable()
export class OpportunitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(queue: string) {
    if (!QUEUE.includes(queue as QueueName)) {
      throw new BadRequestException(`Queue must be one of: ${QUEUE.join(', ')}`);
    }
    const rows = await this.prisma.opportunity.findMany({ include, orderBy: { code: 'asc' } });
    const selected = queue as QueueName;
    const prepared = rows
      .map((row) => {
        const guidance = buildGuidance(toEngine(row), ASSESSMENT_AS_OF);
        return { row, guidance };
      })
      .filter(({ row, guidance }) => this.matchesQueue(selected, row, guidance));

    if (selected === 'overdue') {
      prepared.sort((a, b) => {
        const score = (b.guidance.urgencyScore ?? 0) - (a.guidance.urgencyScore ?? 0);
        if (score !== 0) return score;
        const days = (b.guidance.daysOverdue ?? 0) - (a.guidance.daysOverdue ?? 0);
        if (days !== 0) return days;
        return a.row.code.localeCompare(b.row.code);
      });
    } else if (selected === 'all') {
      prepared.sort((a, b) => Number(a.guidance.excluded) - Number(b.guidance.excluded) || a.row.code.localeCompare(b.row.code));
    }

    return {
      queue: selected,
      asOf: ASSESSMENT_AS_OF,
      asOfLabel: formatLongDate(ASSESSMENT_AS_OF),
      referenceDate: REFERENCE_DATE_LABEL,
      valueUsedInScore: false as const,
      items: prepared.map(({ row, guidance }, index) => ({
        id: row.id,
        code: row.code,
        customerName: row.customerName,
        stage: row.stage,
        status: row.status,
        value: row.value,
        currency: row.currency,
        valueLabel: guidance.valueLabel,
        followUpDate: row.followUpDate?.toISOString() ?? null,
        followUpDateLabel: row.followUpDate ? formatLongDate(row.followUpDate.toISOString()) : null,
        nextStep: row.nextStep,
        owner: row.owner ? { id: row.owner.id, name: row.owner.name } : null,
        location: row.location,
        timing: row.timing,
        needs: row.needs,
        rank: selected === 'overdue' ? index + 1 : null,
        headline: guidance.headline,
        overdue: guidance.overdue,
        daysOverdue: guidance.daysOverdue,
        missingFollowUpDate: guidance.missingFollowUpDate,
        unassigned: guidance.unassigned,
        urgencyScore: guidance.urgencyScore,
        valueUsedInScore: guidance.valueUsedInScore,
        reasons: guidance.reasons,
        flags: guidance.flags,
        citations: guidance.citations,
        scoreBreakdown: guidance.scoreBreakdown,
        conflicts: guidance.conflicts,
      })),
    };
  }

  async get(id: string) {
    const row = await this.findRow(id);
    return this.present(row);
  }

  async create(actorId: string, input: CreateOpportunityDto) {
    if (input.ownerId) await this.assertUser(input.ownerId);
    const code = await this.nextCode();
    const stage = input.stage;
    const status = isClosed({ stage, status: 'open' }) ? 'closed' : 'open';
    const row = await this.prisma.opportunity.create({
      data: {
        code,
        customerName: input.customerName.trim(),
        needs: blankToNull(input.needs),
        location: blankToNull(input.location),
        timing: blankToNull(input.timing),
        stage,
        status,
        value: input.value ?? null,
        nextStep: blankToNull(input.nextStep),
        followUpDate: input.followUpDate ? new Date(input.followUpDate) : null,
        ownerId: input.ownerId ?? null,
        auditLogs: {
          create: {
            actorId,
            action: 'OPPORTUNITY_CREATED',
            detail: `${code} created. Initial follow-up date ${
              input.followUpDate ? formatLongDate(input.followUpDate) : 'not recorded'
            }. Later date changes require approval.`,
          },
        },
      },
      include,
    });
    return this.present(row);
  }

  async update(actorId: string, id: string, input: UpdateOpportunityDto) {
    const existing = await this.findRow(id);
    const stage = input.stage ?? (existing.stage as Stage);
    const status = isClosed({ stage, status: 'open' }) ? 'closed' : 'open';
    const row = await this.prisma.opportunity.update({
      where: { id: existing.id },
      data: {
        customerName: input.customerName?.trim() ?? existing.customerName,
        needs: input.needs !== undefined ? blankToNull(input.needs) : existing.needs,
        location: input.location !== undefined ? blankToNull(input.location) : existing.location,
        timing: input.timing !== undefined ? blankToNull(input.timing) : existing.timing,
        stage,
        status,
        value: input.value !== undefined ? input.value : existing.value,
        nextStep: input.nextStep !== undefined ? blankToNull(input.nextStep) : existing.nextStep,
        auditLogs: {
          create: {
            actorId,
            action: 'OPPORTUNITY_UPDATED',
            detail: `${existing.code} record fields were updated. Follow-up date was not changed by this action.`,
          },
        },
      },
      include,
    });
    return this.present(row);
  }

  async assign(actorId: string, id: string, input: AssignOwnerDto) {
    const existing = await this.findRow(id);
    const owner = await this.assertUser(input.ownerId);
    const row = await this.prisma.opportunity.update({
      where: { id: existing.id },
      data: {
        ownerId: owner.id,
        auditLogs: {
          create: {
            actorId,
            action: 'OWNER_ASSIGNED',
            detail: `${existing.code} assigned to ${owner.name}.`,
          },
        },
      },
      include,
    });
    return this.present(row);
  }

  async addNote(actorId: string, id: string, input: CreateNoteDto) {
    const existing = await this.findRow(id);
    const code = `${existing.code.replace('OPP', 'N')}-${existing.notes.length + 1}`;
    await this.prisma.note.create({
      data: {
        code,
        body: input.body.trim(),
        opportunityId: existing.id,
        authorId: actorId,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        opportunityId: existing.id,
        actorId,
        action: 'NOTE_ADDED',
        detail: `${code} added to ${existing.code}. Notes are source data and do not override playbook rules.`,
      },
    });
    return this.get(existing.id);
  }

  async saveDraft(actorId: string, id: string, input: SaveDraftDto) {
    const existing = await this.findRow(id);
    const engine = toEngine(existing);
    const guidance = buildGuidance(engine, ASSESSMENT_AS_OF);
    const warnings = reviewDraftText(`${input.body}\n${input.nextStep}`, engine);
    await this.prisma.followUpDraft.create({
      data: {
        opportunityId: existing.id,
        authorId: actorId,
        body: input.body.trim(),
        nextStep: input.nextStep.trim(),
        status: 'draft',
        playbookSections: JSON.stringify(guidance.draft?.playbook ?? guidance.citations.playbook),
        warnings: JSON.stringify(warnings),
      },
    });
    await this.prisma.auditLog.create({
      data: {
        opportunityId: existing.id,
        actorId,
        action: 'DRAFT_SAVED',
        detail: `Draft saved on ${existing.code} for human review. It was not sent.`,
      },
    });
    return this.get(existing.id);
  }

  async proposeFollowUp(actorId: string, id: string, input: ProposeFollowUpDto) {
    const existing = await this.findRow(id);
    const proposed = new Date(input.proposedDate);
    if (Number.isNaN(proposed.getTime())) {
      throw new BadRequestException('Proposed date is not valid');
    }
    const currentKey = existing.followUpDate ? formatLongDate(existing.followUpDate.toISOString()) : null;
    const proposedKey = formatLongDate(proposed.toISOString());
    if (currentKey === proposedKey) {
      throw new BadRequestException('Proposed date matches the current follow-up date');
    }
    const change = await this.prisma.followUpChange.create({
      data: {
        opportunityId: existing.id,
        requestedById: actorId,
        currentDate: existing.followUpDate,
        proposedDate: proposed,
        status: 'pending',
      },
      include: { requestedBy: { select: { id: true, name: true } } },
    });
    await this.prisma.auditLog.create({
      data: {
        opportunityId: existing.id,
        actorId,
        action: 'FOLLOW_UP_CHANGE_REQUESTED',
        detail: `${existing.code}: current ${currentKey ?? 'not recorded'}, proposed ${proposedKey}. Not applied.`,
      },
    });
    return presentChange(change, existing.code);
  }

  async approveFollowUp(actorId: string, changeId: string) {
    const change = await this.prisma.followUpChange.findUnique({
      where: { id: changeId },
      include: { opportunity: true },
    });
    if (!change) throw new NotFoundException('Follow-up change not found');
    if (change.status !== 'pending') {
      throw new BadRequestException('Only a pending change can be approved');
    }
    const proposedLabel = formatLongDate(change.proposedDate.toISOString());
    const currentLabel = change.currentDate
      ? formatLongDate(change.currentDate.toISOString())
      : 'not recorded';
    await this.prisma.$transaction([
      this.prisma.followUpChange.update({
        where: { id: change.id },
        data: { status: 'approved', resolvedAt: new Date() },
      }),
      this.prisma.opportunity.update({
        where: { id: change.opportunityId },
        data: { followUpDate: change.proposedDate },
      }),
      this.prisma.auditLog.create({
        data: {
          opportunityId: change.opportunityId,
          actorId,
          action: 'FOLLOW_UP_DATE_APPROVED',
          detail: `${change.opportunity.code}: follow-up date changed from ${currentLabel} to ${proposedLabel} after approval.`,
        },
      }),
    ]);
    return this.get(change.opportunityId);
  }

  async rejectFollowUp(actorId: string, changeId: string) {
    const change = await this.prisma.followUpChange.findUnique({
      where: { id: changeId },
      include: { opportunity: true },
    });
    if (!change) throw new NotFoundException('Follow-up change not found');
    if (change.status !== 'pending') {
      throw new BadRequestException('Only a pending change can be rejected');
    }
    await this.prisma.$transaction([
      this.prisma.followUpChange.update({
        where: { id: change.id },
        data: { status: 'rejected', resolvedAt: new Date() },
      }),
      this.prisma.auditLog.create({
        data: {
          opportunityId: change.opportunityId,
          actorId,
          action: 'FOLLOW_UP_DATE_REJECTED',
          detail: `${change.opportunity.code}: proposed follow-up date ${formatLongDate(change.proposedDate.toISOString())} was rejected. The current date is unchanged.`,
        },
      }),
    ]);
    return this.get(change.opportunityId);
  }

  private matchesQueue(
    queue: QueueName,
    row: Row,
    guidance: ReturnType<typeof buildGuidance>,
  ): boolean {
    if (queue === 'all') return true;
    if (queue === 'overdue') return guidance.overdue;
    if (queue === 'missing_date') return guidance.missingFollowUpDate;
    if (queue === 'unassigned') return guidance.unassigned && !guidance.excluded;
    if (queue === 'first_contact') return row.stage === 'new_enquiry' && row.status === 'open';
    if (queue === 'qualified') return row.stage === 'qualified' && row.status === 'open';
    if (queue === 'commercial') {
      return (row.stage === 'proposal' || row.stage === 'negotiation') && row.status === 'open';
    }
    return false;
  }

  private present(row: Row) {
    const guidance = buildGuidance(toEngine(row), ASSESSMENT_AS_OF);
    return {
      id: row.id,
      code: row.code,
      customerName: row.customerName,
      needs: row.needs,
      location: row.location,
      timing: row.timing,
      stage: row.stage,
      status: row.status,
      value: row.value,
      currency: row.currency,
      followUpDate: row.followUpDate?.toISOString() ?? null,
      nextStep: row.nextStep,
      owner: row.owner,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      notes: row.notes.map((note) => ({
        id: note.id,
        code: note.code,
        body: note.body,
        createdAt: note.createdAt.toISOString(),
        createdAtLabel: formatLongDate(note.createdAt.toISOString()),
        author: note.author,
      })),
      drafts: row.drafts.map((draft) => ({
        id: draft.id,
        body: draft.body,
        nextStep: draft.nextStep,
        status: draft.status,
        playbook: JSON.parse(draft.playbookSections) as string[],
        warnings: JSON.parse(draft.warnings) as string[],
        createdAt: draft.createdAt.toISOString(),
        author: draft.author,
        autoSend: false as const,
      })),
      changes: row.changes.map((change) => presentChange(change, row.code)),
      auditLogs: row.auditLogs.map((entry) => ({
        id: entry.id,
        action: entry.action,
        detail: entry.detail,
        createdAt: entry.createdAt.toISOString(),
        actor: entry.actor,
      })),
      guidance,
      referenceDate: REFERENCE_DATE_LABEL,
    };
  }

  private async findRow(id: string) {
    const row = await this.prisma.opportunity.findFirst({
      where: { OR: [{ id }, { code: id }] },
      include,
    });
    if (!row) throw new NotFoundException('Opportunity not found');
    return row;
  }

  private async assertUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true },
    });
    if (!user) throw new BadRequestException('That owner does not exist');
    return user;
  }

  private async nextCode() {
    const rows = await this.prisma.opportunity.findMany({ select: { code: true } });
    const max = rows.reduce((highest, row) => {
      const value = Number(row.code.replace(/\D/g, ''));
      return Number.isFinite(value) ? Math.max(highest, value) : highest;
    }, 2400);
    return `OPP-${max + 1}`;
  }
}
