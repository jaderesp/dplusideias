import { Body, Controller, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

import { IdeiaFacade } from '../../../application/facades/ideia.facade';
import { toClassificacaoDto } from '../dto/ideia.mapper';
import { ErrorResponseDto, ValidationErrorResponseDto } from '../dto/swagger-response.dto';
import { CriarClassificacaoDto } from './dto/criar-classificacao.dto';
import { ClassificacaoResponseDto } from './dto/ideia-response.dto';

@ApiTags('Classificação')
@Controller('ideias/:id/classificacao')
export class ClassificacaoController {
  constructor(private readonly ideiaFacade: IdeiaFacade) {}

  @Post()
  @ApiOperation({ summary: 'Registrar classificação final da ideia' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiCreatedResponse({ type: ClassificacaoResponseDto })
  @ApiBadRequestResponse({ type: ValidationErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  async criar(@Param('id', ParseIntPipe) id: number, @Body() body: CriarClassificacaoDto) {
    const classificacao = await this.ideiaFacade.classificar(id, body);
    return toClassificacaoDto(classificacao);
  }

  @Get()
  @ApiOperation({ summary: 'Consultar classificação de uma ideia' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: ClassificacaoResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  async obter(@Param('id', ParseIntPipe) id: number) {
    const classificacao = await this.ideiaFacade.obterClassificacao(id);
    return toClassificacaoDto(classificacao);
  }
}
