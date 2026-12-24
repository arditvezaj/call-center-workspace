jest.mock('../../prisma/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

import { Test, TestingModule } from '@nestjs/testing';
import { LeadClassification, LeadStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { LeadScoringService } from './lead-scoring.service';
import { LeadsService } from './leads.service';

describe('LeadsService', () => {
  let service: LeadsService;
  let prisma: {
    lead: {
      create: jest.Mock;
      createMany: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      lead: {
        create: jest.fn(),
        createMany: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LeadsService,
        LeadScoringService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<LeadsService>(LeadsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('clears nullable lead fields and recalculates score on update', async () => {
    const existingLead = {
      id: 'lead-1',
      name: 'Jane Buyer',
      company: 'Acme',
      email: 'jane@example.com',
      phone: '+15555550123',
      status: LeadStatus.NEW,
      score: 80,
      classification: LeadClassification.HOT,
      opportunityValue: 9000,
      lastContactAt: null,
      followUpAt: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      notes: [],
    };

    prisma.lead.findUnique.mockResolvedValue(existingLead);
    prisma.lead.update.mockImplementation(({ data }) =>
      Promise.resolve({
        ...existingLead,
        ...data,
        notes: [],
      }),
    );

    const result = await service.update('lead-1', {
      name: ' Jane Buyer ',
      company: null,
      email: null,
      phone: null,
      opportunityValue: null,
    });

    expect(prisma.lead.update).toHaveBeenCalledWith({
      where: { id: 'lead-1' },
      data: {
        name: 'Jane Buyer',
        company: null,
        email: null,
        phone: null,
        opportunityValue: null,
        score: 0,
        classification: LeadClassification.COLD,
      },
      include: { notes: { orderBy: { createdAt: 'desc' } } },
    });
    expect(result).toMatchObject({
      company: null,
      email: null,
      phone: null,
      opportunityValue: null,
      score: 0,
      classification: LeadClassification.COLD,
      recommendedAction: 'Nurture lead',
    });
  });

  it('imports new leads and reports duplicate and invalid rows', async () => {
    prisma.lead.findMany.mockResolvedValue([
      { name: 'Jane', company: null, email: 'jane@example.com', phone: null },
    ]);
    prisma.lead.createMany.mockImplementation(({ data }) =>
      Promise.resolve({ count: data.length }),
    );

    const result = await service.importLeads({
      leads: [
        { name: ' New ', email: 'new@example.com', opportunityValue: '9000' },
        { name: 'Jane B', email: 'JANE@example.com' },
        { name: 'New again', email: 'new@example.com' },
        { name: '', email: 'x@example.com' },
        { name: 'Bad', email: 'nope', opportunityValue: 'abc' },
        { name: 'Week', lastContactAt: '2026-W10' },
        { name: 'Extra', id: 'injected' },
      ],
    });

    const [{ data }] = prisma.lead.createMany.mock.calls[0];
    expect(data).toHaveLength(2);
    expect(data[0]).toMatchObject({
      name: 'New',
      opportunityValue: 9000,
      score: 45,
      classification: LeadClassification.COLD,
    });
    expect(data[1]).not.toHaveProperty('id');
    expect(result.created).toBe(2);
    expect(result.skipped.map(({ index, reason }) => [index, reason])).toEqual([
      [1, 'DUPLICATE'],
      [2, 'DUPLICATE'],
      [3, 'INVALID'],
      [4, 'INVALID'],
      [5, 'INVALID'],
    ]);
  });

  describe('with a stored lead', () => {
    const daysFromNow = (days: number) =>
      new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const lead = {
      id: 'lead-1',
      name: 'Jane Buyer',
      company: 'Acme',
      email: 'jane@example.com',
      phone: '+15555550123',
      status: LeadStatus.NEW,
      score: 100,
      classification: LeadClassification.HOT,
      opportunityValue: 9000,
      lastContactAt: null as Date | null,
      followUpAt: null as Date | null,
      createdAt: new Date(),
      updatedAt: new Date(),
      notes: [],
    };

    beforeEach(() => {
      prisma.lead.update.mockImplementation(({ data }) =>
        Promise.resolve({ ...lead, ...data }),
      );
    });

    it('recalculates stale scores and sorts by the live score', async () => {
      const stale = {
        ...lead,
        id: 'stale',
        opportunityValue: null,
        lastContactAt: daysFromNow(-40),
      };
      const fresh = {
        ...lead,
        id: 'fresh',
        score: 80,
        lastContactAt: daysFromNow(-1),
      };
      prisma.lead.findMany.mockResolvedValue([stale, fresh]);

      const result = await service.findAll();

      expect(result.map(({ id, score }) => [id, score])).toEqual([
        ['fresh', 100],
        ['stale', 55],
      ]);
      expect(result[1].classification).toBe(LeadClassification.WARM);
    });

    it('recommends actions based on status and follow-up date', async () => {
      prisma.lead.findMany.mockResolvedValue([
        { ...lead, status: LeadStatus.WON },
        { ...lead, followUpAt: daysFromNow(-1) },
        { ...lead, followUpAt: daysFromNow(1) },
      ]);

      const result = await service.findAll();

      expect(result.map((item) => item.recommendedAction)).toEqual([
        'No action needed',
        'Follow up now',
        'Call within 24h',
      ]);
    });

    it('schedules and clears a follow-up', async () => {
      prisma.lead.findUnique.mockResolvedValue(lead);
      const date = daysFromNow(2);

      const scheduled = await service.updateFollowUp('lead-1', {
        followUpAt: date.toISOString(),
      });
      const cleared = await service.updateFollowUp('lead-1', {
        followUpAt: null,
      });

      expect(scheduled.followUpAt).toEqual(date);
      expect(cleared.followUpAt).toBeNull();
    });

    it('rejects past dates and closed leads', async () => {
      prisma.lead.findUnique.mockResolvedValueOnce(lead);
      await expect(
        service.updateFollowUp('lead-1', {
          followUpAt: daysFromNow(-1).toISOString(),
        }),
      ).rejects.toThrow('must be in the future');

      prisma.lead.findUnique.mockResolvedValueOnce({
        ...lead,
        status: LeadStatus.LOST,
      });
      await expect(
        service.updateFollowUp('lead-1', {
          followUpAt: daysFromNow(1).toISOString(),
        }),
      ).rejects.toThrow('closed lead');
    });

    it('clears the follow-up when a lead is closed', async () => {
      prisma.lead.findUnique.mockResolvedValue({
        ...lead,
        followUpAt: daysFromNow(1),
      });

      await service.updateStatus('lead-1', { status: LeadStatus.WON });

      expect(prisma.lead.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ followUpAt: null }),
        }),
      );
    });
  });
});
