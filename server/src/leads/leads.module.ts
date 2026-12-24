import { Module } from '@nestjs/common';
import { LeadScoringService } from './lead-scoring.service';
import { LeadsController } from './leads.controller';
import { LeadsService } from './leads.service';

@Module({
  controllers: [LeadsController],
  providers: [LeadsService, LeadScoringService],
  exports: [LeadScoringService],
})
export class LeadsModule {}
