import 'reflect-metadata';

import { MODULE_METADATA } from '@nestjs/common/constants';
import { Prisma, ResultadoClassificacao } from '@prisma/client';

import {
  Classificacao as DomainClassificacao,
  ResultadoClassificacao as DomainResultadoClassificacao,
} from '../../../src/domain/entities/classificacao.entity';
import { Ideia } from '../../../src/domain/entities/ideia.entity';
import { Observacao } from '../../../src/domain/entities/observacao.entity';
import { IdeiaJaClassificadaError } from '../../../src/domain/errors/domain-errors';
import { PrismaIdeiaRepository } from '../../../src/infrastructure/database/repositories/prisma-ideia.repository';
import { PrismaModule } from '../../../src/infrastructure/database/prisma/prisma.module';
import { PrismaService } from '../../../src/infrastructure/database/prisma/prisma.service';

function prismaIdeiaCompleta(
  overrides: Partial<{
    id: number;
    classificacao: {
      id: number;
      ideiaId: number;
      dataClassificacao: Date;
      resultado: ResultadoClassificacao;
      parecer: string;
      reResponsavelClassificacao: string;
    } | null;
  }> = {},
) {
  return {
    id: overrides.id ?? 1,
    reAutor: '12345',
    oQuePodeSerMelhorado: 'Tempo de atendimento',
    comoEFeitoHoje: 'Atendimento por email',
    comoPodeSerMelhorado: 'Usar sistema com SLA',
    qualBeneficio: 'Reduzir tempo medio',
    dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
    createdAt: new Date('2026-06-10T00:00:00.000Z'),
    updatedAt: new Date('2026-06-10T00:00:00.000Z'),
    observacoes: [
      {
        id: 1,
        ideiaId: overrides.id ?? 1,
        dataObservacao: new Date('2026-06-12T00:00:00.000Z'),
        observacao: 'Observacao existente',
        reResponsavelAvaliacao: '999',
        createdAt: new Date('2026-06-12T00:00:00.000Z'),
      },
    ],
    classificacao: overrides.classificacao === undefined ? null : overrides.classificacao,
  };
}

describe('Prisma repository e service', () => {
  it('deve expor metadados do PrismaModule', () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, PrismaModule);
    const exportsMetadata = Reflect.getMetadata(MODULE_METADATA.EXPORTS, PrismaModule);

    expect(providers).toEqual([PrismaService]);
    expect(exportsMetadata).toEqual([PrismaService]);
  });

  it('deve conectar e desconectar via PrismaService', async () => {
    const service = new PrismaService();
    const connectSpy = jest.spyOn(service, '$connect').mockResolvedValue(undefined);
    const disconnectSpy = jest.spyOn(service, '$disconnect').mockResolvedValue(undefined);

    await service.onModuleInit();
    await service.onModuleDestroy();

    expect(connectSpy).toHaveBeenCalledTimes(1);
    expect(disconnectSpy).toHaveBeenCalledTimes(1);
  });

  it('deve criar, buscar, listar e atualizar ideias', async () => {
    const createRecord = prismaIdeiaCompleta();
    const updateRecord = prismaIdeiaCompleta({
      id: 2,
      classificacao: {
        id: 3,
        ideiaId: 2,
        dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
        resultado: ResultadoClassificacao.IMPLANTADA,
        parecer: 'Aplicada',
        reResponsavelClassificacao: '888',
      },
    });
    const prismaMock = {
      ideia: {
        create: jest.fn().mockResolvedValue(createRecord),
        findUnique: jest.fn().mockResolvedValueOnce(createRecord).mockResolvedValueOnce(null),
        findMany: jest
          .fn()
          .mockResolvedValueOnce([
            {
              ...createRecord,
              observacoes: undefined,
              classificacao: null,
            },
          ])
          .mockResolvedValueOnce([
            {
              ...createRecord,
              observacoes: undefined,
              classificacao: null,
            },
          ]),
        count: jest.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(1),
        update: jest.fn().mockResolvedValue(updateRecord),
      },
      observacao: {
        create: jest.fn(),
      },
      classificacao: {
        create: jest.fn(),
      },
      $transaction: jest.fn(async (operations: Array<Promise<unknown>>) => Promise.all(operations)),
    } as any;

    const repository = new PrismaIdeiaRepository(prismaMock);
    const ideia = Ideia.criar({
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
    });
    ideia.definirId(2);

    const criada = await repository.criar(ideia);
    const encontrada = await repository.buscarPorId(1);
    const inexistente = await repository.buscarPorId(99);
    const listagemSemStatus = await repository.listar({ page: 1, limit: 10 });
    const listagemEmAvaliacao = await repository.listar({
      status: 'EM_AVALIACAO',
      page: 1,
      limit: 10,
    });
    const atualizada = await repository.atualizar(ideia);

    expect(criada.id).toBe(1);
    expect(encontrada?.observacoes).toHaveLength(1);
    expect(inexistente).toBeNull();
    expect(listagemSemStatus.total).toBe(1);
    expect(listagemEmAvaliacao.data[0].classificacao).toBeNull();
    expect(atualizada.classificacao?.resultado).toBe('IMPLANTADA');
    expect(prismaMock.ideia.findMany).toHaveBeenNthCalledWith(1, {
      where: {},
      orderBy: { id: 'asc' },
      skip: 0,
      take: 10,
      include: {
        observacoes: false,
        classificacao: true,
      },
    });
    expect(prismaMock.ideia.findMany).toHaveBeenNthCalledWith(2, {
      where: { classificacao: null },
      orderBy: { id: 'asc' },
      skip: 0,
      take: 10,
      include: {
        observacoes: false,
        classificacao: true,
      },
    });
  });

  it('deve listar usando filtro por resultado final', async () => {
    const prismaMock = {
      ideia: {
        findMany: jest.fn().mockResolvedValue([
          {
            ...prismaIdeiaCompleta({
              classificacao: {
                id: 3,
                ideiaId: 1,
                dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
                resultado: ResultadoClassificacao.CANCELADA,
                parecer: 'Cancelada',
                reResponsavelClassificacao: '999',
              },
            }),
            observacoes: undefined,
          },
        ]),
        count: jest.fn().mockResolvedValue(1),
      },
      observacao: { create: jest.fn() },
      classificacao: { create: jest.fn() },
      $transaction: jest.fn(async (operations: Array<Promise<unknown>>) => Promise.all(operations)),
    } as any;

    const repository = new PrismaIdeiaRepository(prismaMock);
    const result = await repository.listar({
      status: DomainResultadoClassificacao.CANCELADA,
      page: 2,
      limit: 5,
    });

    expect(result.data[0].classificacao?.resultado).toBe('CANCELADA');
    expect(prismaMock.ideia.findMany).toHaveBeenCalledWith({
      where: {
        classificacao: {
          is: {
            resultado: 'CANCELADA',
          },
        },
      },
      orderBy: { id: 'asc' },
      skip: 5,
      take: 5,
      include: {
        observacoes: false,
        classificacao: true,
      },
    });
  });

  it('deve salvar observacao e classificacao convertendo enums do Prisma', async () => {
    const prismaMock = {
      ideia: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
      },
      observacao: {
        create: jest.fn().mockResolvedValue({
          id: 10,
          ideiaId: 1,
          dataObservacao: new Date('2026-06-12T00:00:00.000Z'),
          observacao: 'Observacao persistida',
          reResponsavelAvaliacao: '999',
        }),
      },
      classificacao: {
        create: jest
          .fn()
          .mockResolvedValueOnce({
            id: 11,
            ideiaId: 1,
            dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
            resultado: ResultadoClassificacao.CANCELADA,
            parecer: 'Sem viabilidade',
            reResponsavelClassificacao: '888',
          })
          .mockResolvedValueOnce({
            id: 12,
            ideiaId: 1,
            dataClassificacao: new Date('2026-06-21T00:00:00.000Z'),
            resultado: ResultadoClassificacao.IMPLANTADA,
            parecer: 'Aplicada',
            reResponsavelClassificacao: '777',
          }),
      },
      $transaction: jest.fn(),
    } as any;

    const repository = new PrismaIdeiaRepository(prismaMock);
    const observacao = Observacao.criar(1, {
      dataObservacao: new Date('2026-06-12T00:00:00.000Z'),
      observacao: 'Observacao persistida',
      reResponsavelAvaliacao: '999',
    });
    const classificacaoCancelada = DomainClassificacao.criar(1, {
      dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
      resultado: DomainResultadoClassificacao.CANCELADA,
      parecer: 'Sem viabilidade',
      reResponsavelClassificacao: '888',
    });
    const classificacaoImplantada = DomainClassificacao.criar(1, {
      dataClassificacao: new Date('2026-06-21T00:00:00.000Z'),
      resultado: DomainResultadoClassificacao.IMPLANTADA,
      parecer: 'Aplicada',
      reResponsavelClassificacao: '777',
    });

    const observacaoSalva = await repository.salvarObservacao(1, observacao);
    const classificacao1 = await repository.salvarClassificacao(1, classificacaoCancelada);
    const classificacao2 = await repository.salvarClassificacao(1, classificacaoImplantada);

    expect(observacaoSalva.id).toBe(10);
    expect(classificacao1.resultado).toBe('CANCELADA');
    expect(classificacao2.resultado).toBe('IMPLANTADA');
  });

  it('deve converter erro P2002 em erro de dominio e relancar outros erros', async () => {
    const duplicateError = new Prisma.PrismaClientKnownRequestError('Duplicado', {
      code: 'P2002',
      clientVersion: '6.19.3',
    });
    const genericError = new Error('Falha inesperada');
    const prismaMock = {
      ideia: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
      },
      observacao: {
        create: jest.fn(),
      },
      classificacao: {
        create: jest.fn().mockRejectedValueOnce(duplicateError).mockRejectedValueOnce(genericError),
      },
      $transaction: jest.fn(),
    } as any;

    const repository = new PrismaIdeiaRepository(prismaMock);
    const classificacao = DomainClassificacao.criar(1, {
      dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
      resultado: DomainResultadoClassificacao.CANCELADA,
      parecer: 'Sem viabilidade',
      reResponsavelClassificacao: '888',
    });

    await expect(repository.salvarClassificacao(1, classificacao)).rejects.toThrow(
      IdeiaJaClassificadaError,
    );
    await expect(repository.salvarClassificacao(1, classificacao)).rejects.toThrow(genericError);
  });
});
