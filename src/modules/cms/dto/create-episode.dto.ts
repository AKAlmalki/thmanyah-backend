import { IsEnum, IsInt, IsISO8601, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum EpisodeStatusDto {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export class CreateEpisodeDto {
  @ApiProperty({ example: 'Episode 1' })
  @IsString()
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional({ example: 'Episode description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 3600, description: 'Duration in seconds.' })
  @IsInt()
  @Min(0)
  duration!: number;

  @ApiPropertyOptional({
    example: '2026-01-29T12:00:00.000Z',
    description: 'Optional publish date (ISO 8601).',
  })
  @IsOptional()
  @IsISO8601()
  publishDate?: string;

  @ApiPropertyOptional({ example: 'https://youtube.com/watch?v=abc123' })
  @IsOptional()
  @IsString()
  videoUrl?: string;

  @ApiPropertyOptional({ enum: EpisodeStatusDto, example: EpisodeStatusDto.DRAFT })
  @IsOptional()
  @IsEnum(EpisodeStatusDto)
  status?: EpisodeStatusDto;
}

