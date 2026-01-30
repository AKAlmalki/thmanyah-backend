import { IsEnum, IsInt, IsISO8601, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EpisodeStatusDto } from './create-episode.dto';

export class UpdateEpisodeDto {
  @ApiProperty({
    example: 1,
    description:
      'Optimistic locking version. Must match the current row version, otherwise the API returns a conflict.',
  })
  @IsInt()
  @Min(1)
  version!: number;

  @ApiPropertyOptional({ example: 'Updated episode title' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({ example: 'Updated episode description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 120, description: 'Duration in seconds.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  duration?: number;

  @ApiPropertyOptional({ example: '2026-01-29T12:00:00.000Z' })
  @IsOptional()
  @IsISO8601()
  publishDate?: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/video.mp4' })
  @IsOptional()
  @IsString()
  videoUrl?: string;

  @ApiPropertyOptional({ enum: EpisodeStatusDto, example: EpisodeStatusDto.PUBLISHED })
  @IsOptional()
  @IsEnum(EpisodeStatusDto)
  status?: EpisodeStatusDto;
}

