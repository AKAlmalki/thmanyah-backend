import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateEpisodeDto } from './dto/create-episode.dto';
import { CreateProgramDto } from './dto/create-program.dto';
import { UpdateEpisodeDto } from './dto/update-episode.dto';
import { UpdateProgramDto } from './dto/update-program.dto';
import { CMS_EPISODE_PUBLISHED_EVENT } from '../sync/events';

@Injectable()
export class CmsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async listAuditLogs(params: {
    entityType?: string;
    entityId?: string;
    limit?: number;
  }) {
    return this.prisma.auditLog.findMany({
      where: {
        ...(params.entityType ? { entityType: params.entityType } : {}),
        ...(params.entityId ? { entityId: params.entityId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(Math.max(params.limit ?? 50, 1), 200),
    });
  }

  async listPrograms(params: { limit?: number; includeDeleted?: boolean }) {
    const take = Math.min(Math.max(params.limit ?? 50, 1), 200);
    return this.prisma.program.findMany({
      where: params.includeDeleted ? {} : { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  async getProgram(programId: string, includeDeleted?: boolean) {
    const program = await this.prisma.program.findFirst({
      where: {
        id: programId,
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
    });
    if (!program) throw new NotFoundException('Program not found');
    return program;
  }

  async updateProgram(programId: string, dto: UpdateProgramDto, actorId?: string) {
    const actor = actorId ?? process.env.DEFAULT_ACTOR_ID ?? 'system';

    return this.prisma.$transaction(async (tx: any) => {
      const previous = await tx.program.findFirst({
        where: { id: programId, deletedAt: null },
      });
      if (!previous) throw new NotFoundException('Program not found');

      const updated = await tx.program.updateMany({
        where: { id: programId, version: dto.version, deletedAt: null },
        data: {
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.type !== undefined ? { type: dto.type } : {}),
          ...(dto.coverImage !== undefined ? { coverImage: dto.coverImage } : {}),
          ...(dto.metadata !== undefined ? { metadata: dto.metadata as any } : {}),
          version: { increment: 1 },
        },
      });

      if (updated.count !== 1) {
        throw new ConflictException('Program was modified, please retry');
      }

      const next = await tx.program.findFirst({ where: { id: programId } });

      await tx.auditLog.create({
        data: {
          entityType: 'Program',
          entityId: programId,
          action: 'UPDATE',
          actorId: actor,
          previous: JSON.parse(JSON.stringify(previous)) as any,
          next: JSON.parse(JSON.stringify(next)) as any,
        },
      });

      return next;
    });
  }

  async softDeleteProgram(programId: string, version: number, actorId?: string) {
    const actor = actorId ?? process.env.DEFAULT_ACTOR_ID ?? 'system';

    return this.prisma.$transaction(async (tx: any) => {
      const previous = await tx.program.findFirst({
        where: { id: programId, deletedAt: null },
      });
      if (!previous) throw new NotFoundException('Program not found');

      const updated = await tx.program.updateMany({
        where: { id: programId, version, deletedAt: null },
        data: { deletedAt: new Date(), version: { increment: 1 } },
      });
      if (updated.count !== 1) {
        throw new ConflictException('Program was modified, please retry');
      }

      const next = await tx.program.findFirst({ where: { id: programId } });
      await tx.auditLog.create({
        data: {
          entityType: 'Program',
          entityId: programId,
          action: 'SOFT_DELETE',
          actorId: actor,
          previous: JSON.parse(JSON.stringify(previous)) as any,
          next: JSON.parse(JSON.stringify(next)) as any,
        },
      });

      return { ok: true };
    });
  }

  async createProgram(dto: CreateProgramDto) {
    return this.prisma.program.create({
      data: {
        title: dto.title,
        description: dto.description,
        type: dto.type as any,
        coverImage: dto.coverImage,
        metadata: dto.metadata as any,
      },
    });
  }

  async listEpisodes(programId: string, params: { limit?: number; includeDeleted?: boolean }) {
    const take = Math.min(Math.max(params.limit ?? 50, 1), 200);
    return this.prisma.episode.findMany({
      where: {
        programId,
        ...(params.includeDeleted ? {} : { deletedAt: null }),
      },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  async getEpisode(episodeId: string, includeDeleted?: boolean) {
    const episode = await this.prisma.episode.findFirst({
      where: {
        id: episodeId,
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
      include: { program: true },
    });
    if (!episode) throw new NotFoundException('Episode not found');
    return episode;
  }

  async updateEpisode(episodeId: string, dto: UpdateEpisodeDto, actorId?: string) {
    const actor = actorId ?? process.env.DEFAULT_ACTOR_ID ?? 'system';

    return this.prisma.$transaction(async (tx: any) => {
      const previous = await tx.episode.findFirst({
        where: { id: episodeId, deletedAt: null },
        include: { program: true },
      });
      if (!previous) throw new NotFoundException('Episode not found');

      const updated = await tx.episode.updateMany({
        where: { id: episodeId, version: dto.version, deletedAt: null },
        data: {
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.duration !== undefined ? { duration: dto.duration } : {}),
          ...(dto.publishDate !== undefined ? { publishDate: new Date(dto.publishDate) } : {}),
          ...(dto.videoUrl !== undefined ? { videoUrl: dto.videoUrl } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          version: { increment: 1 },
        },
      });
      if (updated.count !== 1) {
        throw new ConflictException('Episode was modified, please retry');
      }

      const next = await tx.episode.findFirst({
        where: { id: episodeId },
        include: { program: true },
      });

      await tx.auditLog.create({
        data: {
          entityType: 'Episode',
          entityId: episodeId,
          action: 'UPDATE',
          actorId: actor,
          previous: JSON.parse(JSON.stringify(previous)) as any,
          next: JSON.parse(JSON.stringify(next)) as any,
        },
      });

      // If a published episode changes, resync it to discovery (same event as publish).
      if (next?.status === 'PUBLISHED') {
        this.eventEmitter.emit(CMS_EPISODE_PUBLISHED_EVENT, { episodeId });
      }

      return next;
    });
  }

  async softDeleteEpisode(episodeId: string, version: number, actorId?: string) {
    const actor = actorId ?? process.env.DEFAULT_ACTOR_ID ?? 'system';

    return this.prisma.$transaction(async (tx: any) => {
      const previous = await tx.episode.findFirst({
        where: { id: episodeId, deletedAt: null },
        include: { program: true },
      });
      if (!previous) throw new NotFoundException('Episode not found');

      const updated = await tx.episode.updateMany({
        where: { id: episodeId, version, deletedAt: null },
        data: { deletedAt: new Date(), version: { increment: 1 } },
      });
      if (updated.count !== 1) {
        throw new ConflictException('Episode was modified, please retry');
      }

      const next = await tx.episode.findFirst({
        where: { id: episodeId },
        include: { program: true },
      });

      await tx.auditLog.create({
        data: {
          entityType: 'Episode',
          entityId: episodeId,
          action: 'SOFT_DELETE',
          actorId: actor,
          previous: JSON.parse(JSON.stringify(previous)) as any,
          next: JSON.parse(JSON.stringify(next)) as any,
        },
      });

      return { ok: true };
    });
  }

  async createEpisode(programId: string, dto: CreateEpisodeDto) {
    const program = await this.prisma.program.findFirst({
      where: { id: programId, deletedAt: null },
      select: { id: true },
    });
    if (!program) throw new NotFoundException('Program not found');

    return this.prisma.episode.create({
      data: {
        programId,
        title: dto.title,
        description: dto.description,
        duration: dto.duration,
        publishDate: dto.publishDate ? new Date(dto.publishDate) : undefined,
        videoUrl: dto.videoUrl,
        status: dto.status,
      },
    });
  }

  async publishEpisode(episodeId: string, actorId?: string) {
    const actor = actorId ?? process.env.DEFAULT_ACTOR_ID ?? 'system';

    const { next } = await this.prisma.$transaction(async (tx: any) => {
      const previous = await tx.episode.findFirst({
        where: { id: episodeId, deletedAt: null },
        include: { program: true },
      });

      if (!previous) throw new NotFoundException('Episode not found');

      if (previous.status === 'PUBLISHED') {
        return { next: previous, previous };
      }

      const updated = await tx.episode.updateMany({
        where: { id: episodeId, version: previous.version },
        data: {
          status: 'PUBLISHED',
          version: { increment: 1 },
          publishDate: previous.publishDate ?? new Date(),
        },
      });

      if (updated.count !== 1) {
        throw new ConflictException('Episode was modified, please retry');
      }

      const next = await tx.episode.findFirst({
        where: { id: episodeId },
        include: { program: true },
      });
      if (!next) throw new NotFoundException('Episode not found after publish');

      const previousSnapshot = JSON.parse(
        JSON.stringify(previous),
      ) as any;
      const nextSnapshot = JSON.parse(JSON.stringify(next)) as any;

      await tx.auditLog.create({
        data: {
          entityType: 'Episode',
          entityId: episodeId,
          action: 'PUBLISH',
          actorId: actor,
          previous: previousSnapshot,
          next: nextSnapshot,
        },
      });

      return { next, previous };
    });

    // Emit outside the transaction to avoid side effects before commit.
    this.eventEmitter.emit(CMS_EPISODE_PUBLISHED_EVENT, { episodeId });

    return next;
  }
}

