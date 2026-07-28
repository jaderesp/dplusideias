import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CriarIdeiaDto {
  @ApiProperty({ example: '12345', maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  reAutor!: string;

  @ApiProperty({ example: 'Tempo de resposta do suporte interno' })
  @IsString()
  @IsNotEmpty()
  oQuePodeSerMelhorado!: string;

  @ApiProperty({ example: 'Chamados são abertos por e-mail sem SLA definido' })
  @IsString()
  @IsNotEmpty()
  comoEFeitoHoje!: string;

  @ApiProperty({ example: 'Implantar ferramenta de ticket com SLA' })
  @IsString()
  @IsNotEmpty()
  comoPodeSerMelhorado!: string;

  @ApiProperty({ example: 'Redução do tempo médio de atendimento' })
  @IsString()
  @IsNotEmpty()
  qualBeneficio!: string;

  @ApiProperty({ example: '2026-06-10', format: 'date' })
  @IsDateString()
  dataRegistro!: string;
}
