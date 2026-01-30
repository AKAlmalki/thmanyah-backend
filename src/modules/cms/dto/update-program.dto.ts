import { IsEnum, IsInt, IsObject, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProgramTypeDto } from './create-program.dto';

export class UpdateProgramDto {
  @ApiProperty({
    example: 1,
    description:
      'Optimistic locking version. Must match the current row version, otherwise the API returns a conflict.',
  })
  @IsInt()
  @Min(1)
  version!: number;

  @ApiPropertyOptional({ example: 'Updated program title' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({ example: 'Updated description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: ProgramTypeDto, example: ProgramTypeDto.DOCUMENTARY })
  @IsOptional()
  @IsEnum(ProgramTypeDto)
  type?: ProgramTypeDto;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/programs/cover.png' })
  @IsOptional()
  @IsString()
  coverImage?: string;

  @ApiPropertyOptional({ type: 'object', additionalProperties: true, example: { language: 'ar' } })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

