import { Test, TestingModule } from '@nestjs/testing';
import { CallOutcome } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { LeadScoringService } from '../leads/lead-scoring.service';
import { NotesService } from './notes.service';

describe('NotesService', () => {
  let service: NotesService;
  const lead = {
    id: 'lead-1',
    status: 'NEW',
    lastContactAt: null,
    followUpAt: null,
    notes: [],
  };
  const prisma = {
    lead: { findUnique: jest.fn(), update: jest.fn() },
    note: { create: jest.fn() },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotesService,
        LeadScoringService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<NotesService>(NotesService);

    jest.resetAllMocks();
    prisma.lead.findUnique.mockResolvedValue(lead);
    prisma.lead.update.mockImplementation(({ data }) =>
      Promise.resolve({ ...lead, ...data }),
    );
    prisma.note.create.mockImplementation(({ data }) => Promise.resolve(data));
    prisma.$transaction.mockImplementation((run) => run(prisma));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('logs a call outcome without note content', async () => {
    const result = await service.create({
      leadId: 'lead-1',
      outcome: CallOutcome.CONNECTED,
    });

    expect(result).toMatchObject({ content: '', outcome: 'CONNECTED' });
    expect(result.lead.lastContactAt).toBeInstanceOf(Date);
    expect(result.lead.score).toBe(20);
  });

  it.each([
    CallOutcome.VOICEMAIL,
    CallOutcome.NO_ANSWER,
    CallOutcome.WRONG_NUMBER,
  ])('does not count %s as contact', async (outcome) => {
    const result = await service.create({ leadId: 'lead-1', outcome });

    expect(result.lead.lastContactAt).toBeNull();
    expect(result.lead.score).toBe(0);
  });

  it('rejects an empty note without an outcome', async () => {
    await expect(
      service.create({ leadId: 'lead-1', content: '  ' }),
    ).rejects.toThrow('must not be empty');
  });
});
