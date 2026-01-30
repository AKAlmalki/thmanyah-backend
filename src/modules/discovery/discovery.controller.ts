import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { DiscoveryService } from './discovery.service';

@ApiTags('Discovery')
@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}

  @ApiOperation({ summary: 'List episodes for a program (read-optimized)' })
  @ApiParam({ name: 'programId' })
  @ApiQuery({ name: 'limit', required: false, example: 50 })
  @ApiOkResponse({ description: 'Flattened episode items from DynamoDB' })
  @Get('programs/:programId/episodes')
  listEpisodes(
    @Param('programId') programId: string,
    @Query('limit') limit?: string,
  ) {
    return this.discovery.listEpisodesByProgram(
      programId,
      limit ? Number(limit) : undefined,
    );
  }

  @ApiOperation({ summary: 'Get a single episode item by programId + episodeId' })
  @ApiParam({ name: 'programId' })
  @ApiParam({ name: 'episodeId' })
  @ApiOkResponse({ description: 'Flattened episode item from DynamoDB' })
  @ApiNotFoundResponse({ description: 'Not found' })
  @Get('programs/:programId/episodes/:episodeId')
  async getEpisode(
    @Param('programId') programId: string,
    @Param('episodeId') episodeId: string,
  ) {
    const item = await this.discovery.getEpisode(programId, episodeId);
    if (!item) throw new NotFoundException('Not found');
    return item;
  }
}

