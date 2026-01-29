import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PrismaService } from '../common/prisma/prisma.service';
import { DiscoveryRepository } from '../discovery/discovery.repository';
import {
  CMS_EPISODE_PUBLISHED_EVENT,
  type CmsEpisodePublishedEvent,
} from './events';

@Injectable()
export class SyncListener {
  private readonly logger = new Logger(SyncListener.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly discovery: DiscoveryRepository,
  ) {}

  @OnEvent(CMS_EPISODE_PUBLISHED_EVENT, { async: true })
  async handleEpisodePublished(event: CmsEpisodePublishedEvent) {
    if (!event?.episodeId) {
      this.logger.warn('Invalid CmsEpisodePublishedEvent payload');
      return;
    }
    const episode = await this.prisma.episode.findFirst({
      where: { id: event.episodeId, deletedAt: null },
      include: { program: true },
    });

    if (!episode) {
      this.logger.warn(`Episode not found for sync: ${event.episodeId}`);
      return;
    }

    if (episode.status !== 'PUBLISHED') {
      this.logger.warn(`Episode is not published, skipping sync: ${episode.id}`);
      return;
    }

    await this.discovery.upsertEpisode({
      PK: episode.programId,
      SK: episode.id,
      programId: episode.programId,
      episodeId: episode.id,
      programTitle: episode.program.title,
      episodeTitle: episode.title,
      status: episode.status,
      publishDate: episode.publishDate?.toISOString() ?? null,
      metadata: episode.program.metadata ?? undefined,
    });
  }
}

