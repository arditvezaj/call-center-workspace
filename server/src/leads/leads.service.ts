import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LeadStatus } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { CheckDuplicateDto } from './dto/check-duplicate.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { ImportLeadsDto } from './dto/import-leads.dto';
import { UpdateFollowUpDto } from './dto/update-follow-up.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { Duplicate, DuplicateFinder, LeadIdentity } from './duplicate-finder';
import {
  isClosed,
  LEAD_INCLUDE,
  LeadResponse,
  LeadScoringService,
  LeadWithNotes,
} from './lead-scoring.service';

export type ImportResult = {
  created: number;
  /** `index` is the position of the row in the request. */
  skipped: {
    index: number;
    reason: 'DUPLICATE' | 'INVALID';
    message: string;
  }[];
};

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scoring: LeadScoringService,
  ) {}

  async create(data: CreateLeadDto): Promise<LeadResponse> {
    this.validateStatus(data.status);

    const lead = await this.prisma.lead.create({
      data: this.buildCreateData(data),
      include: LEAD_INCLUDE,
    });

    return this.scoring.toResponse(lead);
  }

  /** Reports another lead that has the same details, if any. */
  async checkDuplicate({
    excludeId,
    ...data
  }: CheckDuplicateDto): Promise<{ duplicate: Duplicate<LeadIdentity & { id: string }> | null }> {
    const leads = await this.prisma.lead.findMany({
      where: excludeId ? { id: { not: excludeId } } : {},
      select: { id: true, name: true, company: true, email: true, phone: true },
    });

    return { duplicate: new DuplicateFinder(leads).find(data) };
  }

  /** Creates the valid, new leads and reports why the others were skipped. */
  async importLeads({ leads: rows }: ImportLeadsDto): Promise<ImportResult> {
    const duplicates = new DuplicateFinder<LeadIdentity>(
      await this.prisma.lead.findMany({
        select: { name: true, company: true, email: true, phone: true },
      }),
    );
    const newLeads: ReturnType<typeof this.buildCreateData>[] = [];
    const skipped: ImportResult['skipped'] = [];

    for (const [index, row] of rows.entries()) {
      const lead = plainToInstance(CreateLeadDto, row);
      const errors = (await validate(lead, { whitelist: true })).flatMap(
        ({ constraints }) => Object.values(constraints ?? {}),
      );
      // Some ISO 8601 formats pass validation but are not supported by Date.
      if (
        !errors.length &&
        lead.lastContactAt &&
        Number.isNaN(Date.parse(lead.lastContactAt))
      ) {
        errors.push('lastContactAt must be a valid date');
      }
      if (errors.length) {
        skipped.push({ index, reason: 'INVALID', message: errors.join(', ') });
        continue;
      }

      const duplicate = duplicates.find(lead);
      if (duplicate) {
        skipped.push({
          index,
          reason: 'DUPLICATE',
          message: `same ${duplicate.match} as another lead`,
        });
        continue;
      }

      duplicates.add(lead);
      newLeads.push(this.buildCreateData(lead));
    }

    const { count } = await this.prisma.lead.createMany({ data: newLeads });

    return { created: count, skipped };
  }

  async findAll(): Promise<LeadResponse[]> {
    const leads = await this.prisma.lead.findMany({
      include: LEAD_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return leads
      .map((lead) => this.scoring.toResponse(lead))
      .sort((a, b) => b.score - a.score);
  }

  async findOne(id: string): Promise<LeadResponse> {
    const lead = await this.findLeadOrThrow(id);

    return this.scoring.toResponse(lead);
  }

  async update(id: string, data: UpdateLeadDto): Promise<LeadResponse> {
    this.validateStatus(data.status);

    const existingLead = await this.findLeadOrThrow(id);
    const updateData = this.normalizeLeadDates(data);
    const scoreInput = {
      ...existingLead,
      ...updateData,
    };

    const score = this.scoring.calculateScore(scoreInput);
    const classification = this.scoring.classify(score);

    const lead = await this.prisma.lead.update({
      where: { id },
      data: {
        ...updateData,
        ...(data.status && isClosed(data.status) ? { followUpAt: null } : {}),
        score,
        classification,
      },
      include: LEAD_INCLUDE,
    });

    return this.scoring.toResponse(lead);
  }

  async updateStatus(
    id: string,
    { status }: UpdateStatusDto,
  ): Promise<LeadResponse> {
    this.validateStatus(status);

    const existingLead = await this.findLeadOrThrow(id);
    const lastContactAt = new Date();
    const score = this.scoring.calculateScore({
      ...existingLead,
      lastContactAt,
    });
    const classification = this.scoring.classify(score);

    const lead = await this.prisma.lead.update({
      where: { id },
      data: {
        status,
        ...(isClosed(status) ? { followUpAt: null } : {}),
        lastContactAt,
        score,
        classification,
      },
      include: LEAD_INCLUDE,
    });

    return this.scoring.toResponse(lead);
  }

  async updateFollowUp(
    id: string,
    { followUpAt }: UpdateFollowUpDto,
  ): Promise<LeadResponse> {
    const existingLead = await this.findLeadOrThrow(id);
    const date = followUpAt === null ? null : new Date(followUpAt);

    if (date && isClosed(existingLead.status)) {
      throw new BadRequestException(
        'Cannot schedule a follow-up for a closed lead',
      );
    }

    if (date && date.getTime() <= Date.now()) {
      throw new BadRequestException('Follow-up date must be in the future');
    }

    const lead = await this.prisma.lead.update({
      where: { id },
      data: { followUpAt: date },
      include: LEAD_INCLUDE,
    });

    return this.scoring.toResponse(lead);
  }

  async remove(id: string): Promise<LeadResponse> {
    await this.findLeadOrThrow(id);

    const lead = await this.prisma.lead.delete({
      where: { id },
      include: LEAD_INCLUDE,
    });

    return this.scoring.toResponse(lead);
  }

  private buildCreateData(data: CreateLeadDto) {
    const leadData = this.normalizeLeadDates(data);
    const score = this.scoring.calculateScore(leadData);

    return {
      ...leadData,
      score,
      classification: this.scoring.classify(score),
    };
  }

  private async findLeadOrThrow(id: string): Promise<LeadWithNotes> {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: LEAD_INCLUDE,
    });

    if (!lead) {
      throw new NotFoundException(`Lead with id "${id}" was not found`);
    }

    return lead;
  }

  private validateStatus(status?: LeadStatus): void {
    if (status && !Object.values(LeadStatus).includes(status)) {
      throw new BadRequestException('Invalid lead status');
    }
  }

  private normalizeLeadDates<T extends { lastContactAt?: string | null }>(
    data: T,
  ): Omit<T, 'lastContactAt'> & { lastContactAt?: Date } {
    const { lastContactAt, ...rest } = data;
    const normalized = { ...rest } as Omit<T, 'lastContactAt'> & {
      name?: string;
      company?: string | null;
      email?: string | null;
      phone?: string | null;
    };

    if (typeof normalized.name === 'string') {
      normalized.name = normalized.name.trim();
    }

    for (const key of ['company', 'email', 'phone'] as const) {
      const value = normalized[key];

      if (typeof value === 'string') {
        normalized[key] = value.trim() || null;
      }
    }

    return {
      ...normalized,
      ...(lastContactAt ? { lastContactAt: new Date(lastContactAt) } : {}),
    };
  }
}
