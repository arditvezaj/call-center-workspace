import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Note } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  LEAD_INCLUDE,
  LeadResponse,
  LeadScoringService,
} from '../leads/lead-scoring.service';
import { CreateNoteDto } from './dto/create-note.dto';

type NoteWithLead = Note & { lead: LeadResponse };

@Injectable()
export class NotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scoring: LeadScoringService,
  ) {}

  async create({ leadId, content }: CreateNoteDto): Promise<NoteWithLead> {
    const trimmedContent = content.trim();

    if (!trimmedContent) {
      throw new BadRequestException('Note content must not be empty');
    }

    const lead = await this.prisma.lead.findUnique({
      where: { id: leadId },
    });

    if (!lead) {
      throw new NotFoundException(`Lead with id "${leadId}" was not found`);
    }

    const lastContactAt = new Date();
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
