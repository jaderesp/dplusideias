import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: 'IDEIA_NAO_ENCONTRADA' })
  error!: string;

  @ApiProperty({ example: 'Ideia 1 não encontrada.' })
  message!: string;
}

export class ValidationErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({
    example: ['reAutor must be shorter than or equal to 20 characters'],
    type: [String],
  })
  message!: string[];

  @ApiProperty({ example: 'Bad Request' })
  error!: string;
}

export class HealthResponseDto {
  @ApiProperty({ example: 'ok' })
  status!: string;
}
