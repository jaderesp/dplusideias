import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { ResultadoClassificacao } from '../../../../domain/entities/classificacao.entity';

export class CriarClassificacaoDto {
  @ApiProperty({ example: '2026-06-20', format: 'date' })
  @IsDateString()
  dataClassificacao!: string;

  @ApiProperty({ enum: ResultadoClassificacao, example: ResultadoClassificacao.IMPLANTADA })
  @IsEnum(ResultadoClassificacao)
  resultado!: ResultadoClassificacao;

  @ApiProperty({ example: 'Aplicado no setor X com sucesso.' })
  @IsString()
  @IsNotEmpty()
  parecer!: string;

  @ApiProperty({ example: '999', maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  reResponsavelClassificacao!: string;
}
