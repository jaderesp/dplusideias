import { ApiProperty } from '@nestjs/swagger';

import { ResultadoClassificacao } from '../../../../domain/entities/classificacao.entity';

export class ObservacaoResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: '2026-06-12' })
  dataObservacao!: string;

  @ApiProperty({ example: 'Ideia viável tecnicamente, aguardando avaliação financeira.' })
  observacao!: string;

  @ApiProperty({ example: '999' })
  reResponsavelAvaliacao!: string;
}

export class ClassificacaoResponseDto {
  @ApiProperty({ example: '2026-06-20' })
  dataClassificacao!: string;

  @ApiProperty({ enum: ResultadoClassificacao, example: ResultadoClassificacao.IMPLANTADA })
  resultado!: ResultadoClassificacao;

  @ApiProperty({ example: 'Aplicado no setor X com sucesso.' })
  parecer!: string;

  @ApiProperty({ example: '999' })
  reResponsavelClassificacao!: string;
}

export class IdeiaResumoResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Ideia 1' })
  codigo!: string;

  @ApiProperty({ example: '12345' })
  reAutor!: string;

  @ApiProperty({ example: 'Tempo de resposta do suporte interno' })
  oQuePodeSerMelhorado!: string;

  @ApiProperty({
    enum: ['EM_AVALIACAO', 'CANCELADA', 'IMPLANTADA'],
    example: 'EM_AVALIACAO',
  })
  status!: 'EM_AVALIACAO' | 'CANCELADA' | 'IMPLANTADA';

  @ApiProperty({ example: '2026-06-10' })
  dataRegistro!: string;
}

export class IdeiaDetalhesResponseDto extends IdeiaResumoResponseDto {
  @ApiProperty({ example: 'Chamados são abertos por e-mail sem SLA definido' })
  comoEFeitoHoje!: string;

  @ApiProperty({ example: 'Implantar ferramenta de ticket com SLA' })
  comoPodeSerMelhorado!: string;

  @ApiProperty({ example: 'Redução do tempo médio de atendimento' })
  qualBeneficio!: string;

  @ApiProperty({ type: () => ObservacaoResponseDto, isArray: true })
  observacoes!: ObservacaoResponseDto[];

  @ApiProperty({ type: () => ClassificacaoResponseDto, nullable: true })
  classificacao!: ClassificacaoResponseDto | null;
}

export class ListaPaginadaIdeiasResponseDto {
  @ApiProperty({ type: () => IdeiaResumoResponseDto, isArray: true })
  data!: IdeiaResumoResponseDto[];

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 1 })
  total!: number;
}
