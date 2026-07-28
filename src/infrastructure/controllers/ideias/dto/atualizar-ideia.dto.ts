import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, ValidateIf } from 'class-validator';

export class AtualizarIdeiaDto {
  @ApiPropertyOptional({ example: 'Texto corrigido do problema identificado' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsOptional()
  oQuePodeSerMelhorado?: string;

  @ApiPropertyOptional({ example: 'Fluxo atual descrito com mais precisão' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsOptional()
  comoEFeitoHoje?: string;

  @ApiPropertyOptional({ example: 'Nova abordagem sugerida após revisão' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsOptional()
  comoPodeSerMelhorado?: string;

  @ApiPropertyOptional({ example: 'Benefício revisado com texto mais claro' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsOptional()
  qualBeneficio?: string;
}
