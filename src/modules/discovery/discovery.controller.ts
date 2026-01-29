import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { DiscoveryService } from './discovery.service';

@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}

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

