import { Test } from '@nestjs/testing';

import { AtualizarIdeiaUseCase } from '../../../src/application/use-cases/atualizar-ideia.use-case';
import { ResultadoClassificacao } from '../../../src/domain/entities/classificacao.entity';
import { Ideia } from '../../../src/domain/entities/ideia.entity';
import {
  IdeiaJaClassificadaError,
  IdeiaNaoEncontradaError,
} from '../../../src/domain/errors/domain-errors';
import {
  IDEIA_REPOSITORY,
  IdeiaRepository,
} from '../../../src/application/repositories/ideia.repository';
import { Observacao } from '../../../src/domain/entities/observacao.entity';
import { Classificacao } from '../../../src/domain/entities/classificacao.entity';

class FakeIdeiaRepository implements IdeiaRepository {
  private readonly ideias = new Map<number, Ideia>();

  constructor(ideiasIniciais: Ideia[] = []) {
    for (const ideia of ideiasIniciais) {
      this.ideias.set(ideia.id, ideia);
    }
  }

  async criar(ideia: Ideia): Promise<Ideia> {
    this.ideias.set(ideia.id, ideia);
    return ideia;
  }

  async buscarPorId(id: number): Promise<Ideia | null> {
    return this.ideias.get(id) ?? null;
  }

  async listar(): Promise<{ data: Ideia[]; page: number; limit: number; total: number }> {
    const ideias = [...this.ideias.values()];

    return {
      data: ideias,
      page: 1,
      limit: ideias.length || 1,
      total: ideias.length,
    };
  }

  async atualizar(ideia: Ideia): Promise<Ideia> {
    this.ideias.set(ideia.id, ideia);
    return ideia;
  }

  async salvarObservacao(_: number, observacao: Observacao): Promise<Observacao> {
    return observacao;
  }

  async salvarClassificacao(_: number, classificacao: Classificacao): Promise<Classificacao> {
    return classificacao;
  }
}

function criarIdeiaNaoClassificada(id: number): Ideia {
  const ideia = Ideia.criar({
    reAutor: '12345',
    oQuePodeSerMelhorado: 'Tempo de resposta do suporte interno',
    comoEFeitoHoje: 'Chamados por email',
    comoPodeSerMelhorado: 'Ferramenta com SLA',
    qualBeneficio: 'Reducao do tempo medio',
    dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
  });

  ideia.definirId(id);
  return ideia;
}

function criarIdeiaClassificada(id: number): Ideia {
  const ideia = criarIdeiaNaoClassificada(id);

  ideia.classificar({
    dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
    resultado: ResultadoClassificacao.IMPLANTADA,
    parecer: 'Aplicada com sucesso',
    reResponsavelClassificacao: '999',
  });

  return ideia;
}

describe('AtualizarIdeiaUseCase', () => {
  it('deve atualizar uma ideia antes da classificacao', async () => {
    const repository = new FakeIdeiaRepository([criarIdeiaNaoClassificada(1)]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        AtualizarIdeiaUseCase,
        {
          provide: IDEIA_REPOSITORY,
          useValue: repository,
        },
      ],
    }).compile();

    const useCase = moduleRef.get(AtualizarIdeiaUseCase);

    const result = await useCase.execute(1, {
      qualBeneficio: 'Reducao do tempo medio com SLA claro',
    });

    expect(result.qualBeneficio).toBe('Reducao do tempo medio com SLA claro');
  });

  it('deve propagar erro de dominio ao tentar atualizar ideia classificada', async () => {
    const repository = new FakeIdeiaRepository([criarIdeiaClassificada(1)]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        AtualizarIdeiaUseCase,
        {
          provide: IDEIA_REPOSITORY,
          useValue: repository,
        },
      ],
    }).compile();

    const useCase = moduleRef.get(AtualizarIdeiaUseCase);

    await expect(
      useCase.execute(1, {
        qualBeneficio: 'Texto corrigido',
      }),
    ).rejects.toThrow(IdeiaJaClassificadaError);
  });

  it('deve lançar erro quando a ideia nao existe', async () => {
    const repository = new FakeIdeiaRepository();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AtualizarIdeiaUseCase,
        {
          provide: IDEIA_REPOSITORY,
          useValue: repository,
        },
      ],
    }).compile();

    const useCase = moduleRef.get(AtualizarIdeiaUseCase);

    await expect(
      useCase.execute(99, {
        qualBeneficio: 'Texto corrigido',
      }),
    ).rejects.toThrow(IdeiaNaoEncontradaError);
  });
});
