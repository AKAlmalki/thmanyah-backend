import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CmsService } from './cms.service';
import { CreateEpisodeDto } from './dto/create-episode.dto';
import { CreateProgramDto } from './dto/create-program.dto';
import { UpdateEpisodeDto } from './dto/update-episode.dto';
import { UpdateProgramDto } from './dto/update-program.dto';

@Controller('cms')
export class CmsController {
  constructor(private readonly cms: CmsService) {}

  @Get('audit-logs')
  listAuditLogs(
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.cms.listAuditLogs({
      entityType,
      entityId,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post('programs')
  createProgram(@Body() dto: CreateProgramDto) {
    return this.cms.createProgram(dto);
  }

  @Get('programs')
  listPrograms(
    @Query('limit') limit?: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.cms.listPrograms({
      limit: limit ? Number(limit) : undefined,
      includeDeleted: includeDeleted === 'true',
    });
  }

  @Get('programs/:programId')
  getProgram(
    @Param('programId') programId: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.cms.getProgram(programId, includeDeleted === 'true');
  }

  @Patch('programs/:programId')
  updateProgram(
    @Param('programId') programId: string,
    @Body() dto: UpdateProgramDto,
    @Headers('x-actor-id') actorId?: string,
  ) {
    return this.cms.updateProgram(programId, dto, actorId);
  }

  @Delete('programs/:programId')
  softDeleteProgram(
    @Param('programId') programId: string,
    @Query('version') version?: string,
    @Headers('x-actor-id') actorId?: string,
  ) {
    const v = Number(version);
    if (!Number.isFinite(v)) throw new BadRequestException('Query param "version" is required');
    return this.cms.softDeleteProgram(programId, v, actorId);
  }

  @Post('programs/:programId/episodes')
  createEpisode(
    @Param('programId') programId: string,
    @Body() dto: CreateEpisodeDto,
  ) {
    return this.cms.createEpisode(programId, dto);
  }

  @Get('programs/:programId/episodes')
  listEpisodes(
    @Param('programId') programId: string,
    @Query('limit') limit?: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.cms.listEpisodes(programId, {
      limit: limit ? Number(limit) : undefined,
      includeDeleted: includeDeleted === 'true',
    });
  }

  @Get('episodes/:episodeId')
  getEpisode(
    @Param('episodeId') episodeId: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.cms.getEpisode(episodeId, includeDeleted === 'true');
  }

  @Patch('episodes/:episodeId')
  updateEpisode(
    @Param('episodeId') episodeId: string,
    @Body() dto: UpdateEpisodeDto,
    @Headers('x-actor-id') actorId?: string,
  ) {
    return this.cms.updateEpisode(episodeId, dto, actorId);
  }

  @Delete('episodes/:episodeId')
  softDeleteEpisode(
    @Param('episodeId') episodeId: string,
    @Query('version') version?: string,
    @Headers('x-actor-id') actorId?: string,
  ) {
    const v = Number(version);
    if (!Number.isFinite(v)) throw new BadRequestException('Query param "version" is required');
    return this.cms.softDeleteEpisode(episodeId, v, actorId);
  }

  @Post('episodes/:episodeId/publish')
  publishEpisode(
    @Param('episodeId') episodeId: string,
    @Headers('x-actor-id') actorId?: string,
  ) {
    return this.cms.publishEpisode(episodeId, actorId);
  }
}

