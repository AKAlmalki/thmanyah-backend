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
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CmsService } from './cms.service';
import { CreateEpisodeDto } from './dto/create-episode.dto';
import { CreateProgramDto } from './dto/create-program.dto';
import { UpdateEpisodeDto } from './dto/update-episode.dto';
import { UpdateProgramDto } from './dto/update-program.dto';

@ApiTags('CMS')
@Controller('cms')
export class CmsController {
  constructor(private readonly cms: CmsService) {}

  @ApiOperation({ summary: 'List audit logs (CMS write actions)' })
  @ApiQuery({ name: 'entityType', required: false, example: 'Episode' })
  @ApiQuery({ name: 'entityId', required: false })
  @ApiQuery({ name: 'limit', required: false, example: 50 })
  @ApiOkResponse({ description: 'Audit logs list' })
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

  @ApiOperation({ summary: 'Create a program' })
  @ApiOkResponse({ description: 'Program created' })
  @Post('programs')
  createProgram(@Body() dto: CreateProgramDto) {
    return this.cms.createProgram(dto);
  }

  @ApiOperation({ summary: 'List programs' })
  @ApiQuery({ name: 'limit', required: false, example: 50 })
  @ApiQuery({ name: 'includeDeleted', required: false, example: false })
  @ApiOkResponse({ description: 'Programs list' })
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

  @ApiOperation({ summary: 'Get a program by id' })
  @ApiParam({ name: 'programId' })
  @ApiQuery({ name: 'includeDeleted', required: false, example: false })
  @ApiOkResponse({ description: 'Program' })
  @ApiNotFoundResponse({ description: 'Program not found' })
  @Get('programs/:programId')
  getProgram(
    @Param('programId') programId: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.cms.getProgram(programId, includeDeleted === 'true');
  }

  @ApiOperation({ summary: 'Update a program (optimistic locking)' })
  @ApiParam({ name: 'programId' })
  @ApiHeader({
    name: 'x-actor-id',
    required: false,
    description: 'Optional actor identifier for audit logs',
  })
  @ApiOkResponse({ description: 'Program updated' })
  @ApiNotFoundResponse({ description: 'Program not found' })
  @ApiConflictResponse({ description: 'Version conflict (stale version)' })
  @Patch('programs/:programId')
  updateProgram(
    @Param('programId') programId: string,
    @Body() dto: UpdateProgramDto,
    @Headers('x-actor-id') actorId?: string,
  ) {
    return this.cms.updateProgram(programId, dto, actorId);
  }

  @ApiOperation({ summary: 'Soft delete a program (optimistic locking)' })
  @ApiParam({ name: 'programId' })
  @ApiQuery({
    name: 'version',
    required: true,
    description: 'Current version for optimistic locking',
    example: 1,
  })
  @ApiHeader({
    name: 'x-actor-id',
    required: false,
    description: 'Optional actor identifier for audit logs',
  })
  @ApiOkResponse({ description: 'Soft-deleted' })
  @ApiBadRequestResponse({ description: 'Missing version query param' })
  @ApiNotFoundResponse({ description: 'Program not found' })
  @ApiConflictResponse({ description: 'Version conflict (stale version)' })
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

  @ApiOperation({ summary: 'Create an episode under a program' })
  @ApiParam({ name: 'programId' })
  @ApiOkResponse({ description: 'Episode created' })
  @ApiNotFoundResponse({ description: 'Program not found' })
  @Post('programs/:programId/episodes')
  createEpisode(
    @Param('programId') programId: string,
    @Body() dto: CreateEpisodeDto,
  ) {
    return this.cms.createEpisode(programId, dto);
  }

  @ApiOperation({ summary: 'List episodes under a program' })
  @ApiParam({ name: 'programId' })
  @ApiQuery({ name: 'limit', required: false, example: 50 })
  @ApiQuery({ name: 'includeDeleted', required: false, example: false })
  @ApiOkResponse({ description: 'Episodes list' })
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

  @ApiOperation({ summary: 'Get an episode by id' })
  @ApiParam({ name: 'episodeId' })
  @ApiQuery({ name: 'includeDeleted', required: false, example: false })
  @ApiOkResponse({ description: 'Episode' })
  @ApiNotFoundResponse({ description: 'Episode not found' })
  @Get('episodes/:episodeId')
  getEpisode(
    @Param('episodeId') episodeId: string,
    @Query('includeDeleted') includeDeleted?: string,
  ) {
    return this.cms.getEpisode(episodeId, includeDeleted === 'true');
  }

  @ApiOperation({ summary: 'Update an episode (optimistic locking)' })
  @ApiParam({ name: 'episodeId' })
  @ApiHeader({
    name: 'x-actor-id',
    required: false,
    description: 'Optional actor identifier for audit logs',
  })
  @ApiOkResponse({ description: 'Episode updated' })
  @ApiNotFoundResponse({ description: 'Episode not found' })
  @ApiConflictResponse({ description: 'Version conflict (stale version)' })
  @Patch('episodes/:episodeId')
  updateEpisode(
    @Param('episodeId') episodeId: string,
    @Body() dto: UpdateEpisodeDto,
    @Headers('x-actor-id') actorId?: string,
  ) {
    return this.cms.updateEpisode(episodeId, dto, actorId);
  }

  @ApiOperation({ summary: 'Soft delete an episode (optimistic locking)' })
  @ApiParam({ name: 'episodeId' })
  @ApiQuery({
    name: 'version',
    required: true,
    description: 'Current version for optimistic locking',
    example: 1,
  })
  @ApiHeader({
    name: 'x-actor-id',
    required: false,
    description: 'Optional actor identifier for audit logs',
  })
  @ApiOkResponse({ description: 'Soft-deleted' })
  @ApiBadRequestResponse({ description: 'Missing version query param' })
  @ApiNotFoundResponse({ description: 'Episode not found' })
  @ApiConflictResponse({ description: 'Version conflict (stale version)' })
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

  @ApiOperation({ summary: 'Publish an episode (writes audit log + triggers sync)' })
  @ApiParam({ name: 'episodeId' })
  @ApiHeader({
    name: 'x-actor-id',
    required: false,
    description: 'Optional actor identifier for audit logs',
  })
  @ApiOkResponse({ description: 'Episode published' })
  @ApiNotFoundResponse({ description: 'Episode not found' })
  @ApiConflictResponse({ description: 'Version conflict (rare; concurrent changes)' })
  @Post('episodes/:episodeId/publish')
  publishEpisode(
    @Param('episodeId') episodeId: string,
    @Headers('x-actor-id') actorId?: string,
  ) {
    return this.cms.publishEpisode(episodeId, actorId);
  }
}

