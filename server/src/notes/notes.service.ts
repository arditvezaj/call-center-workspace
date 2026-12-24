import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CallOutcome, Note } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  LEAD_INCLUDE,
  LeadResponse,
  LeadScoringService,
} from '../leads/lead-scoring.service';
import { CreateNoteDto } from './dto/create-note.dto';

// Calls that never reached the lead, so they do not count as contact.
const UNREACHED_OUTCOMES: CallOutcome[] = [
  CallOutcome.VOICEMAIL,
  CallOutcome.NO_ANSWER,
  CallOutcome.WRONG_NUMBER,
];

type NoteWithLead = Note & { lead: LeadResponse };

@Injectable()
export class NotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scoring: LeadScoringService,
  ) {}

  async create({
    leadId,
    content,
    outcome,
  }: CreateNoteDto): Promise<NoteWithLead> {
    const trimmedContent = content?.trim() ?? '';

    if (!trimmedContent && !outcome) {
      throw new BadRequestException(
        'Note content must not be empty unless a call outcome is given',
      );
    }

    const lead = await this.prisma.lead.findUnique({
      where: { id: leadId },
    });

    if (!lead) {
      throw new NotFoundException(`Lead with id "${leadId}" was not found`);
    }

    const wasReached = !outcome || !UNREACHED_OUTCOMES.includes(outcome);
    const lastContactAt = wasReached ? new Date() : lead.lastContactAt;
    const score = this.scoring.calculateScore({
      ...lead,
      lastContactAt,
    });
    const classification = this.scoring.classify(score);

    const result = await this.prisma.$transaction(async (tx) => {
      const note = await tx.note.create({
        data: {
          leadId,
          content: trimmedContent,
          outcome,
        },
      });

      const updatedLead = await tx.lead.update({
        where: { id: leadId },
        data: {
          lastContactAt,
          score,
          classification,
        },
        include: LEAD_INCLUDE,
      });

      return {
        ...note,
        lead: this.scoring.toResponse(updatedLead),
      };
    });

    return result;
  }
}
