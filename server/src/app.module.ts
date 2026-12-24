import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { LeadsModule } from './leads/leads.module';
import { NotesModule } from './notes/notes.module';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule, LeadsModule, NotesModule],
  controllers: [HealthController],
})
export class AppModule {}
