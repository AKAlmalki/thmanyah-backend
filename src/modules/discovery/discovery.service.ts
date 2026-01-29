import { Injectable } from '@nestjs/common';
import { DiscoveryRepository } from './discovery.repository';

@Injectable()
export class DiscoveryService {
  constructor(private readonly repo: DiscoveryRepository) {}

  getEpisode(programId: string, episodeId: string) {
    return this.repo.getEpisode(programId, episodeId);
  }

  listEpisodesByProgram(programId: string, limit?: number) {
    return this.repo.listEpisodesByProgram(programId, limit);
  }
}

