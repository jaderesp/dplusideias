import 'reflect-metadata';

import { Test } from '@nestjs/testing';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

import { AppModule } from '../../../src/app.module';
import { IdeiaFacade } from '../../../src/application/facades/ideia.facade';
import { HealthController } from '../../../src/infrastructure/controllers/health.controller';
import {
  ErrorResponseDto,
  HealthResponseDto,
  ValidationErrorResponseDto,
} from '../../../src/infrastructure/controllers/dto/swagger-response.dto';
import { ClassificacaoController } from '../../../src/infrastructure/controllers/ideias/classificacao.controller';
import { AtualizarIdeiaDto } from '../../../src/infrastructure/controllers/ideias/dto/atualizar-ideia.dto';
import { CriarClassificacaoDto } from '../../../src/infrastructure/controllers/ideias/dto/criar-classificacao.dto';
import { CriarIdeiaDto } from '../../../src/infrastructure/controllers/ideias/dto/criar-ideia.dto';
import { CriarObservacaoDto } from '../../../src/infrastructure/controllers/ideias/dto/criar-observacao.dto';
import {
  ClassificacaoResponseDto,
  IdeiaDetalhesResponseDto,
  IdeiaResumoResponseDto,
  ListaPaginadaIdeiasResponseDto,
  ObservacaoResponseDto,
} from '../../../src/infrastructure/controllers/ideias/dto/ideia-response.dto';
import { ListarIdeiasQueryDto } from '../../../src/infrastructure/controllers/ideias/dto/listar-ideias-query.dto';
import { IdeiasController } from '../../../src/infrastructure/controllers/ideias/ideias.controller';
import { IdeiasModule } from '../../../src/infrastructure/controllers/ideias/ideias.module';
import { ObservacoesController } from '../../../src/infrastructure/controllers/ideias/observacoes.controller';
import { PrismaModule } from '../../../src/infrastructure/database/prisma/prisma.module';
import {
  Classificacao,
  ResultadoClassificacao,
} from '../../../src/domain/entities/classificacao.entity';
import { Ideia } from '../../../src/domain/entities/ideia.entity';
import { Observacao } from '../../../src/domain/entities/observacao.entity';
import { ConfigModule } from '../../../src/shared/config/config.module';
import { LoggerModule } from '../../../src/shared/logger/logger.module';

describe('HTTP, DTOs e módulos', () => {
  it('deve expor metadados dos módulos principais', () => {
    const appImports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, AppModule);
    const ideiasControllers = Reflect.getMetadata(MODULE_METADATA.CONTROLLERS, IdeiasModule);
    const ideiasProviders = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, IdeiasModule);

    expect(appImports).toEqual([ConfigModule, LoggerModule, PrismaModule, IdeiasModule]);
    expect(ideiasControllers).toEqual([
      IdeiasController,
      ObservacoesController,
      ClassificacaoController,
    ]);
    expect(ideiasProviders).toHaveLength(10);
  });

  it('deve chamar os use cases nos controllers', async () => {
    const ideia = Ideia.criar({
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de resposta',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
    });
    ideia.definirId(1);
    const observacao = Observacao.criar(1, {
      dataObservacao: new Date('2026-06-12T00:00:00.000Z'),
      observacao: 'Obs',
      reResponsavelAvaliacao: '999',
    });

    const classificacaoMock = Classificacao.criar(1, {
      dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
      resultado: ResultadoClassificacao.IMPLANTADA,
      parecer: 'Aplicada',
      reResponsavelClassificacao: '888',
    });

    const facade = {
      criar: jest.fn().mockResolvedValue(ideia),
      listar: jest.fn().mockResolvedValue({
        data: [ideia],
        page: 1,
        limit: 20,
        total: 1,
      }),
      obterDetalhes: jest.fn().mockResolvedValue(ideia),
      atualizar: jest.fn().mockResolvedValue(ideia),
      classificar: jest.fn().mockResolvedValue(classificacaoMock),
      obterClassificacao: jest.fn().mockResolvedValue(classificacaoMock),
      registrarObservacao: jest.fn().mockResolvedValue(observacao),
      listarObservacoes: jest.fn().mockResolvedValue([observacao]),
    } as any;

    const ideiasController = new IdeiasController(facade);
    const observacoesController = new ObservacoesController(facade);
    const classificacaoController = new ClassificacaoController(facade);
    const healthController = new HealthController();

    const result = await ideiasController.criar({ reAutor: '123' } as any);
    expect(result.id).toBe(1);
    expect(result.status).toBe('EM_AVALIACAO');

    const lista = await ideiasController.listar({ page: 1 } as any);
    expect(lista.data).toHaveLength(1);

    const detalhes = await ideiasController.obter(1);
    expect(detalhes.id).toBe(1);

    const atualizada = await ideiasController.atualizar(1, { qualBeneficio: 'Novo' });
    expect(atualizada.id).toBe(1);

    const obsCriada = await observacoesController.criar(1, { observacao: 'Obs' } as any);
    expect(obsCriada.id).toBe(0);

    const obsLista = await observacoesController.listar(1);
    expect(obsLista).toHaveLength(1);

    const classificacao = await classificacaoController.criar(1, {
      resultado: ResultadoClassificacao.IMPLANTADA,
    } as any);
    expect(classificacao.resultado).toBe(ResultadoClassificacao.IMPLANTADA);

    const classificacaoObtida = await classificacaoController.obter(1);
    expect(classificacaoObtida.resultado).toBe(ResultadoClassificacao.IMPLANTADA);
    expect(healthController.getHealth()).toEqual({ status: 'ok' });
  });

  it('deve validar e transformar DTOs de entrada', async () => {
    const criarIdeia = plainToInstance(CriarIdeiaDto, {
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de resposta',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Uso de ferramenta',
      qualBeneficio: 'Reducao do tempo medio',
      dataRegistro: '2026-06-10',
    });
    const atualizarIdeia = plainToInstance(AtualizarIdeiaDto, {
      qualBeneficio: 'Beneficio atualizado',
    });
    const criarObservacao = plainToInstance(CriarObservacaoDto, {
      dataObservacao: '2026-06-12',
      observacao: 'Observacao valida',
      reResponsavelAvaliacao: '999',
    });
    const criarClassificacao = plainToInstance(CriarClassificacaoDto, {
      dataClassificacao: '2026-06-20',
      resultado: ResultadoClassificacao.IMPLANTADA,
      parecer: 'Aplicada com sucesso',
      reResponsavelClassificacao: '999',
    });
    const query = plainToInstance(ListarIdeiasQueryDto, {
      status: 'EM_AVALIACAO',
      page: '2',
      limit: '50',
    });

    expect(await validate(criarIdeia)).toHaveLength(0);
    expect(await validate(atualizarIdeia)).toHaveLength(0);
    expect(await validate(criarObservacao)).toHaveLength(0);
    expect(await validate(criarClassificacao)).toHaveLength(0);
    expect(await validate(query)).toHaveLength(0);
    expect(query.page).toBe(2);
    expect(query.limit).toBe(50);
  });

  it('deve expor classes de resposta usadas no Swagger', () => {
    const erro = Object.assign(new ErrorResponseDto(), {
      error: 'IDEIA_NAO_ENCONTRADA',
      message: 'Ideia 1 não encontrada.',
    });
    const erroValidacao = Object.assign(new ValidationErrorResponseDto(), {
      statusCode: 400,
      message: ['campo invalido'],
      error: 'Bad Request',
    });
    const health = Object.assign(new HealthResponseDto(), { status: 'ok' });
    const observacao = Object.assign(new ObservacaoResponseDto(), {
      id: 1,
      dataObservacao: '2026-06-12',
      observacao: 'Observacao',
      reResponsavelAvaliacao: '999',
    });
    const classificacao = Object.assign(new ClassificacaoResponseDto(), {
      dataClassificacao: '2026-06-20',
      resultado: ResultadoClassificacao.IMPLANTADA,
      parecer: 'Aplicada',
      reResponsavelClassificacao: '888',
    });
    const ideiaResumo = Object.assign(new IdeiaResumoResponseDto(), {
      id: 1,
      codigo: 'Ideia 1',
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de resposta',
      status: 'EM_AVALIACAO' as const,
      dataRegistro: '2026-06-10',
    });
    const ideiaDetalhes = Object.assign(new IdeiaDetalhesResponseDto(), {
      ...ideiaResumo,
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Ferramenta com SLA',
      qualBeneficio: 'Reducao do tempo medio',
      observacoes: [observacao],
      classificacao,
    });
    const lista = Object.assign(new ListaPaginadaIdeiasResponseDto(), {
      data: [ideiaResumo],
      page: 1,
      limit: 20,
      total: 1,
    });

    expect(erro.error).toBe('IDEIA_NAO_ENCONTRADA');
    expect(erroValidacao.statusCode).toBe(400);
    expect(health.status).toBe('ok');
    expect(observacao.id).toBe(1);
    expect(classificacao.resultado).toBe(ResultadoClassificacao.IMPLANTADA);
    expect(ideiaDetalhes.classificacao?.parecer).toBe('Aplicada');
    expect(lista.total).toBe(1);
  });

  it('deve gerar documento Swagger com os tipos aninhados das respostas', async () => {
    const mockUseCase = { execute: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      controllers: [IdeiasController],
      providers: [
        { provide: IdeiaFacade, useValue: { criar: mockUseCase.execute } },
      ],
    })
      .useMocker((token) => ({ execute: jest.fn(), token }))
      .compile();

    const app = moduleRef.createNestApplication();
    await app.init();

    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('Teste').build(),
    );

    expect(document.components?.schemas?.IdeiaDetalhesResponseDto).toBeDefined();
    expect(document.components?.schemas?.ObservacaoResponseDto).toBeDefined();
    expect(document.components?.schemas?.ClassificacaoResponseDto).toBeDefined();
    expect(document.components?.schemas?.ListaPaginadaIdeiasResponseDto).toBeDefined();

    await app.close();
  });
});
