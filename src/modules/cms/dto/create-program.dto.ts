import { IsEnum, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ProgramTypeDto {
  PODCAST = 'PODCAST',
  DOCUMENTARY = 'DOCUMENTARY',
}

export class CreateProgramDto {
  @ApiProperty({ example: 'My Program' })
  @IsString()
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional({ example: 'A short description about the program.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: ProgramTypeDto, example: ProgramTypeDto.PODCAST })
  @IsEnum(ProgramTypeDto)
  type!: ProgramTypeDto;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/programs/cover.png' })
  @IsOptional()
  @IsString()
  coverImage?: string;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    example: { language: 'ar', director: 'Jane Doe' },
    description: 'Flexible metadata stored as JSON.',
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

