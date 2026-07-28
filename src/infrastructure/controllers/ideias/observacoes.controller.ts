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
import { toObservacaoDto } from '../dto/ideia.mapper';
import { ErrorResponseDto, ValidationErrorResponseDto } from '../dto/swagger-response.dto';
import { CriarObservacaoDto } from './dto/criar-observacao.dto';
import { ObservacaoResponseDto } from './dto/ideia-response.dto';

@ApiTags('Observações')
@Controller('ideias/:id/observacoes')
export class ObservacoesController {
  constructor(private readonly ideiaFacade: IdeiaFacade) {}

  @Post()
  @ApiOperation({ summary: 'Registrar observação de avaliação' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiCreatedResponse({ type: ObservacaoResponseDto })
  @ApiBadRequestResponse({ type: ValidationErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  async criar(@Param('id', ParseIntPipe) id: number, @Body() body: CriarObservacaoDto) {
    const observacao = await this.ideiaFacade.registrarObservacao(id, body);
    return toObservacaoDto(observacao);
  }

  @Get()
  @ApiOperation({ summary: 'Listar observações de uma ideia' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: ObservacaoResponseDto, isArray: true })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  async listar(@Param('id', ParseIntPipe) id: number) {
    const observacoes = await this.ideiaFacade.listarObservacoes(id);
    return observacoes.map(toObservacaoDto);
  }
}
