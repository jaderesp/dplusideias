import { Test } from '@nestjs/testing';

import { ClassificarIdeiaUseCase } from '../../../src/application/use-cases/classificar-ideia.use-case';
import { CriarIdeiaUseCase } from '../../../src/application/use-cases/criar-ideia.use-case';
import { ListarIdeiasUseCase } from '../../../src/application/use-cases/listar-ideias.use-case';
import { ListarObservacoesUseCase } from '../../../src/application/use-cases/listar-observacoes.use-case';
import { ObterClassificacaoUseCase } from '../../../src/application/use-cases/obter-classificacao.use-case';
import { ObterDetalhesIdeiaUseCase } from '../../../src/application/use-cases/obter-detalhes-ideia.use-case';
import { RegistrarObservacaoUseCase } from '../../../src/application/use-cases/registrar-observacao.use-case';
import {
  Classificacao,
  ResultadoClassificacao,
} from '../../../src/domain/entities/classificacao.entity';
import { Ideia, StatusIdeia } from '../../../src/domain/entities/ideia.entity';
import { Observacao } from '../../../src/domain/entities/observacao.entity';
import {
  IdeiaAindaNaoClassificadaError,
  IdeiaNaoEncontradaError,
} from '../../../src/domain/errors/domain-errors';
import {
  IDEIA_REPOSITORY,
  IdeiaRepository,
} from '../../../src/application/repositories/ideia.repository';

class FakeIdeiaRepository implements IdeiaRepository {
  private readonly ideias = new Map<number, Ideia>();
  private sequencial = 1;
  private observacaoId = 1;
  private classificacaoId = 1;

  constructor(ideiasIniciais: Ideia[] = []) {
    for (const ideia of ideiasIniciais) {
      this.ideias.set(ideia.id, ideia);
      this.sequencial = Math.max(this.sequencial, ideia.id + 1);
    }
  }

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
    const filtradas = [...this.ideias.values()].filter((ideia) =>
      params.status ? ideia.getStatus() === params.status : true,
    );

    return {
      data: filtradas,
      page: params.page,
      limit: params.limit,
      total: filtradas.length,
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

function criarIdeia(id: number): Ideia {
  const ideia = Ideia.criar({
    reAutor: '12345',
    oQuePodeSerMelhorado: 'Tempo de atendimento',
    comoEFeitoHoje: 'Atendimento por email',
    comoPodeSerMelhorado: 'Usar sistema com SLA',
    qualBeneficio: 'Reduzir tempo medio',
    dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
  });
  ideia.definirId(id);
  return ideia;
}

describe('Use cases', () => {
  it('deve criar ideia', async () => {
    const repository = new FakeIdeiaRepository();
    const moduleRef = await Test.createTestingModule({
      providers: [CriarIdeiaUseCase, { provide: IDEIA_REPOSITORY, useValue: repository }],
    }).compile();

    const useCase = moduleRef.get(CriarIdeiaUseCase);
    const result = await useCase.execute({
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: '2026-06-10',
    });

    expect(result.id).toBe(1);
    expect(result.dataRegistro).toEqual(new Date('2026-06-10T00:00:00.000Z'));
    expect(result.getStatus()).toBe('EM_AVALIACAO');
  });

  it('deve listar ideias com defaults de paginação e filtro opcional', async () => {
    const ideia1 = criarIdeia(1);
    const ideia2 = criarIdeia(2);
    ideia2.classificar({
      dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
      resultado: ResultadoClassificacao.IMPLANTADA,
      parecer: 'Aplicada',
      reResponsavelClassificacao: '999',
    });

    const repository = new FakeIdeiaRepository([ideia1, ideia2]);
    const moduleRef = await Test.createTestingModule({
      providers: [ListarIdeiasUseCase, { provide: IDEIA_REPOSITORY, useValue: repository }],
    }).compile();

    const useCase = moduleRef.get(ListarIdeiasUseCase);

    const semFiltro = await useCase.execute({});
    const comFiltro = await useCase.execute({
      status: ResultadoClassificacao.IMPLANTADA,
      page: 2,
      limit: 5,
    });

    expect(semFiltro.page).toBe(1);
    expect(semFiltro.limit).toBe(20);
    expect(semFiltro.total).toBe(2);
    expect(comFiltro.page).toBe(2);
    expect(comFiltro.limit).toBe(5);
    expect(comFiltro.total).toBe(1);
    expect(comFiltro.data[0].getStatus()).toBe(ResultadoClassificacao.IMPLANTADA);
  });

  it('deve obter detalhes da ideia e lancar erro quando ela nao existe', async () => {
    const repository = new FakeIdeiaRepository([criarIdeia(1)]);
    const moduleRef = await Test.createTestingModule({
      providers: [ObterDetalhesIdeiaUseCase, { provide: IDEIA_REPOSITORY, useValue: repository }],
    }).compile();

    const useCase = moduleRef.get(ObterDetalhesIdeiaUseCase);

    await expect(useCase.execute(2)).rejects.toThrow(IdeiaNaoEncontradaError);

    const result = await useCase.execute(1);
    expect(result.codigo).toBe('Ideia 1');
  });

  it('deve registrar e listar observacoes e falhar quando a ideia nao existe', async () => {
    const repository = new FakeIdeiaRepository([criarIdeia(1)]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        RegistrarObservacaoUseCase,
        ListarObservacoesUseCase,
        { provide: IDEIA_REPOSITORY, useValue: repository },
      ],
    }).compile();

    const registrarUseCase = moduleRef.get(RegistrarObservacaoUseCase);
    const listarUseCase = moduleRef.get(ListarObservacoesUseCase);

    await expect(
      registrarUseCase.execute(2, {
        dataObservacao: '2026-06-12',
        observacao: 'Nao deve existir',
        reResponsavelAvaliacao: '999',
      }),
    ).rejects.toThrow(IdeiaNaoEncontradaError);

    await expect(listarUseCase.execute(2)).rejects.toThrow(IdeiaNaoEncontradaError);

    const observacao = await registrarUseCase.execute(1, {
      dataObservacao: '2026-06-12',
      observacao: 'Observacao registrada',
      reResponsavelAvaliacao: '999',
    });

    const observacoes = await listarUseCase.execute(1);

    expect(observacao.id).toBe(1);
    expect(observacoes).toHaveLength(1);
    expect(observacoes[0].observacao).toBe('Observacao registrada');
  });

  it('deve classificar ideia e obter classificacao cobrindo erros de ausencia', async () => {
    const repository = new FakeIdeiaRepository([criarIdeia(1)]);
    const moduleRef = await Test.createTestingModule({
      providers: [
        ClassificarIdeiaUseCase,
        ObterClassificacaoUseCase,
        { provide: IDEIA_REPOSITORY, useValue: repository },
      ],
    }).compile();

    const classificarUseCase = moduleRef.get(ClassificarIdeiaUseCase);
    const obterUseCase = moduleRef.get(ObterClassificacaoUseCase);

    await expect(
      classificarUseCase.execute(2, {
        dataClassificacao: '2026-06-20',
        resultado: ResultadoClassificacao.CANCELADA,
        parecer: 'Sem viabilidade',
        reResponsavelClassificacao: '999',
      }),
    ).rejects.toThrow(IdeiaNaoEncontradaError);

    await expect(obterUseCase.execute(2)).rejects.toThrow(IdeiaNaoEncontradaError);
    await expect(obterUseCase.execute(1)).rejects.toThrow(IdeiaAindaNaoClassificadaError);

    const classificacao = await classificarUseCase.execute(1, {
      dataClassificacao: '2026-06-20',
      resultado: ResultadoClassificacao.CANCELADA,
      parecer: 'Sem viabilidade',
      reResponsavelClassificacao: '999',
    });

    const obtida = await obterUseCase.execute(1);

    expect(classificacao.resultado).toBe(ResultadoClassificacao.CANCELADA);
    expect(obtida.parecer).toBe('Sem viabilidade');
  });
});
