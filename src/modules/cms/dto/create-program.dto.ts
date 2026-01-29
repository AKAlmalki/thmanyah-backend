import { IsEnum, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export enum ProgramTypeDto {
  PODCAST = 'PODCAST',
  DOCUMENTARY = 'DOCUMENTARY',
}

export class CreateProgramDto {
  @IsString()
  @MaxLength(255)
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(ProgramTypeDto)
  type!: ProgramTypeDto;

  @IsOptional()
  @IsString()
  coverImage?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

