import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CriarObservacaoDto {
  @ApiProperty({ example: '2026-06-12', format: 'date' })
  @IsDateString()
  dataObservacao!: string;

  @ApiProperty({ example: 'Ideia viável tecnicamente, aguardando validação financeira.' })
  @IsString()
  @IsNotEmpty()
  observacao!: string;

  @ApiProperty({ example: '999', maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  reResponsavelAvaliacao!: string;
}
