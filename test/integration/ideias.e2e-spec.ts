import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';

import { AppModule } from '../../src/app.module';
import { Classificacao } from '../../src/domain/entities/classificacao.entity';
import { Ideia, StatusIdeia } from '../../src/domain/entities/ideia.entity';
import { Observacao } from '../../src/domain/entities/observacao.entity';
import { IDEIA_REPOSITORY, IdeiaRepository } from '../../src/domain/repositories/ideia.repository';
import { PrismaService } from '../../src/infrastructure/prisma/prisma.service';
import { DomainExceptionFilter } from '../../src/shared/filters/domain-exception.filter';

class FakeIdeiaRepository implements IdeiaRepository {
  private ideias = new Map<number, Ideia>();
  private sequencial = 1;
  private observacaoId = 1;
  private classificacaoId = 1;

  async criar(ideia: Ideia): Promise<Ideia> {
    ideia.definirId(this.sequencial++);
    this.ideias.set(ideia.id, ideia);
    return ideia;
  }

  async buscarPorId(id: number): Promise<Ideia | null> {
    return this.ideias.get(id) ?? null;
  }

  async listar(params: {
    status?: StatusIdeia;
    page: number;
    limit: number;
  }): Promise<{ data: Ideia[]; page: number; limit: number; total: number }> {
    const todas = [...this.ideias.values()].filter((ideia) =>
      params.status ? ideia.getStatus() === params.status : true,
    );

    return {
      data: todas,
      page: params.page,
      limit: params.limit,
      total: todas.length,
    };
  }

  async atualizar(ideia: Ideia): Promise<Ideia> {
    this.ideias.set(ideia.id, ideia);
    return ideia;
  }

  async salvarObservacao(_: number, observacao: Observacao): Promise<Observacao> {
    return Observacao.reconstituir({
      ...observacao.toPrimitives(),
      id: this.observacaoId++,
    });
  }

  async salvarClassificacao(_: number, classificacao: Classificacao): Promise<Classificacao> {
    return Classificacao.reconstituir({
      ...classificacao.toPrimitives(),
      id: this.classificacaoId++,
    });
  }
}

describe('Ideias API (e2e)', () => {
  let app: INestApplication;
  const prismaServiceStub = {
    onModuleInit: jest.fn(),
    onModuleDestroy: jest.fn(),
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(IDEIA_REPOSITORY)
      .useValue(new FakeIdeiaRepository())
      .overrideProvider(PrismaService)
      .useValue(prismaServiceStub)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('deve criar, observar, classificar e impedir atualizacao posterior', async () => {
    const createResponse = await request(app.getHttpServer()).post('/api/ideias').send({
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de resposta do suporte interno',
      comoEFeitoHoje: 'Chamados por email',
      comoPodeSerMelhorado: 'Ferramenta com SLA',
      qualBeneficio: 'Reducao do tempo medio',
      dataRegistro: '2026-06-10',
    });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.codigo).toBe('Ideia 1');

    const observacaoResponse = await request(app.getHttpServer())
      .post('/api/ideias/1/observacoes')
      .send({
        dataObservacao: '2026-06-12',
        observacao: 'Ideia viavel tecnicamente',
        reResponsavelAvaliacao: '999',
      });

    expect(observacaoResponse.status).toBe(201);

    const classificacaoResponse = await request(app.getHttpServer())
      .post('/api/ideias/1/classificacao')
      .send({
        dataClassificacao: '2026-06-20',
        resultado: 'IMPLANTADA',
        parecer: 'Aplicada com sucesso',
        reResponsavelClassificacao: '999',
      });

    expect(classificacaoResponse.status).toBe(201);

    const updateResponse = await request(app.getHttpServer()).put('/api/ideias/1').send({
      qualBeneficio: 'Texto corrigido',
    });

    expect(updateResponse.status).toBe(409);
    expect(updateResponse.body.error).toBe('IDEIA_JA_CLASSIFICADA');
  });
});
