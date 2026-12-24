import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CheckDuplicateDto } from './dto/check-duplicate.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { ImportLeadsDto } from './dto/import-leads.dto';
import { UpdateFollowUpDto } from './dto/update-follow-up.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { LeadsService } from './leads.service';

@Controller('leads')
export class LeadsController {
  constructor(private readonly service: LeadsService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() body: CreateLeadDto) {
    return this.service.create(body);
  }

  @Post('check-duplicate')
  @HttpCode(200)
  checkDuplicate(@Body() body: CheckDuplicateDto) {
    return this.service.checkDuplicate(body);
  }

  @Post('import')
  importLeads(@Body() body: ImportLeadsDto) {
    return this.service.importLeads(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateLeadDto) {
    return this.service.update(id, body);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() body: UpdateStatusDto) {
    return this.service.updateStatus(id, body);
  }

  @Patch(':id/follow-up')
  updateFollowUp(@Param('id') id: string, @Body() body: UpdateFollowUpDto) {
    return this.service.updateFollowUp(id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
