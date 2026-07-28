import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

import { StatusIdeia } from '../../../../domain/entities/ideia.entity';

const StatusIdeiaHttp = {
  EM_AVALIACAO: 'EM_AVALIACAO',
  CANCELADA: 'CANCELADA',
  IMPLANTADA: 'IMPLANTADA',
} as const;

export class ListarIdeiasQueryDto {
  @ApiPropertyOptional({
    enum: ['EM_AVALIACAO', 'CANCELADA', 'IMPLANTADA'],
    example: 'EM_AVALIACAO',
  })
  @IsOptional()
  @IsEnum(StatusIdeiaHttp)
  status?: StatusIdeia;

  @ApiPropertyOptional({ example: 1, minimum: 1 })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
