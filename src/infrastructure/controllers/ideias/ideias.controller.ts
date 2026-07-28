import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query } from '@nestjs/common';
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
import { toIdeiaDetalhesDto, toIdeiaResumoDto } from '../dto/ideia.mapper';
import { ErrorResponseDto, ValidationErrorResponseDto } from '../dto/swagger-response.dto';
import { AtualizarIdeiaDto } from './dto/atualizar-ideia.dto';
import { CriarIdeiaDto } from './dto/criar-ideia.dto';
import { IdeiaDetalhesResponseDto, ListaPaginadaIdeiasResponseDto } from './dto/ideia-response.dto';
import { ListarIdeiasQueryDto } from './dto/listar-ideias-query.dto';

@ApiTags('Ideias')
@Controller('ideias')
export class IdeiasController {
  constructor(private readonly ideiaFacade: IdeiaFacade) {}

  @Post()
  @ApiOperation({ summary: 'Registrar nova ideia' })
  @ApiCreatedResponse({ type: IdeiaDetalhesResponseDto })
  @ApiBadRequestResponse({ type: ValidationErrorResponseDto })
  async criar(@Body() body: CriarIdeiaDto) {
    const ideia = await this.ideiaFacade.criar(body);
    return toIdeiaDetalhesDto(ideia);
  }

  @Get()
  @ApiOperation({ summary: 'Listar ideias com filtro opcional por status' })
  @ApiOkResponse({ type: ListaPaginadaIdeiasResponseDto })
  @ApiBadRequestResponse({ type: ValidationErrorResponseDto })
  async listar(@Query() query: ListarIdeiasQueryDto) {
    const result = await this.ideiaFacade.listar(query);
    return {
      data: result.data.map(toIdeiaResumoDto),
      page: result.page,
      limit: result.limit,
      total: result.total,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhes de uma ideia' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: IdeiaDetalhesResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  async obter(@Param('id', ParseIntPipe) id: number) {
    const ideia = await this.ideiaFacade.obterDetalhes(id);
    return toIdeiaDetalhesDto(ideia);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Atualizar ideia ainda não classificada' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ type: IdeiaDetalhesResponseDto })
  @ApiBadRequestResponse({ type: ValidationErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  async atualizar(@Param('id', ParseIntPipe) id: number, @Body() body: AtualizarIdeiaDto) {
    const ideia = await this.ideiaFacade.atualizar(id, body);
    return toIdeiaDetalhesDto(ideia);
  }
}
