import {
  Classificacao,
  ResultadoClassificacao,
} from '../../../src/domain/entities/classificacao.entity';
import { Ideia } from '../../../src/domain/entities/ideia.entity';
import { Observacao } from '../../../src/domain/entities/observacao.entity';
import {
  DadosAtualizacaoIdeiaInvalidosError,
  DomainError,
  IdeiaAindaNaoClassificadaError,
  IdeiaNaoEncontradaError,
} from '../../../src/domain/errors/domain-errors';

describe('Modelos de domínio', () => {
  it('deve criar e reconstituir observacao corretamente', () => {
    const dataObservacao = new Date('2026-06-12T00:00:00.000Z');

    const criada = Observacao.criar(1, {
      dataObservacao,
      observacao: 'Observacao inicial',
      reResponsavelAvaliacao: '999',
    });

    expect(criada.id).toBeUndefined();
    expect(criada.ideiaId).toBe(1);
    expect(criada.dataObservacao).toBe(dataObservacao);
    expect(criada.observacao).toBe('Observacao inicial');
    expect(criada.reResponsavelAvaliacao).toBe('999');

    const reconstituida = Observacao.reconstituir({
      ...criada.toPrimitives(),
      id: 10,
    });

    expect(reconstituida.toPrimitives()).toEqual({
      id: 10,
      ideiaId: 1,
      dataObservacao,
      observacao: 'Observacao inicial',
      reResponsavelAvaliacao: '999',
    });
  });

  it('deve criar e reconstituir classificacao corretamente', () => {
    const dataClassificacao = new Date('2026-06-20T00:00:00.000Z');

    const criada = Classificacao.criar(1, {
      dataClassificacao,
      resultado: ResultadoClassificacao.IMPLANTADA,
      parecer: 'Aplicada com sucesso',
      reResponsavelClassificacao: '888',
    });

    expect(criada.id).toBeUndefined();
    expect(criada.ideiaId).toBe(1);
    expect(criada.dataClassificacao).toBe(dataClassificacao);
    expect(criada.resultado).toBe(ResultadoClassificacao.IMPLANTADA);
    expect(criada.parecer).toBe('Aplicada com sucesso');
    expect(criada.reResponsavelClassificacao).toBe('888');

    const reconstituida = Classificacao.reconstituir({
      ...criada.toPrimitives(),
      id: 20,
    });

    expect(reconstituida.toPrimitives()).toEqual({
      id: 20,
      ideiaId: 1,
      dataClassificacao,
      resultado: ResultadoClassificacao.IMPLANTADA,
      parecer: 'Aplicada com sucesso',
      reResponsavelClassificacao: '888',
    });
  });

  it('deve reconstituir ideia com observacoes e classificacao', () => {
    const observacao = Observacao.reconstituir({
      id: 1,
      ideiaId: 2,
      dataObservacao: new Date('2026-06-12T00:00:00.000Z'),
      observacao: 'Observacao existente',
      reResponsavelAvaliacao: '999',
    });
    const classificacao = Classificacao.reconstituir({
      id: 2,
      ideiaId: 2,
      dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
      resultado: ResultadoClassificacao.CANCELADA,
      parecer: 'Sem viabilidade',
      reResponsavelClassificacao: '888',
    });

    const ideia = Ideia.reconstituir({
      id: 2,
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
      observacoes: [observacao],
      classificacao,
    });

    expect(ideia.id).toBe(2);
    expect(ideia.observacoes).toHaveLength(1);
    expect(ideia.classificacao?.resultado).toBe(ResultadoClassificacao.CANCELADA);
    expect(ideia.getStatus()).toBe(ResultadoClassificacao.CANCELADA);
  });

  it('deve aplicar valores padrão ao reconstituir sem observacoes e sem classificacao', () => {
    const ideia = Ideia.reconstituir({
      id: 5,
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
    });

    expect(ideia.observacoes).toEqual([]);
    expect(ideia.classificacao).toBeNull();
  });

  it('deve impedir atualizacao sem campos validos', () => {
    const ideia = Ideia.criar({
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
    });
    ideia.definirId(3);

    expect(() => ideia.atualizarDados({})).toThrow(DadosAtualizacaoIdeiaInvalidosError);
  });

  it('deve manter valores anteriores quando atualizacao parcial omite campos', () => {
    const ideia = Ideia.criar({
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
    });
    ideia.definirId(6);

    ideia.atualizarDados({
      oQuePodeSerMelhorado: 'Tempo de atendimento revisado',
    });

    expect(ideia.oQuePodeSerMelhorado).toBe('Tempo de atendimento revisado');
    expect(ideia.qualBeneficio).toBe('Reduzir tempo medio');
  });

  it('deve adicionar observacao antes da classificacao', () => {
    const ideia = Ideia.criar({
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
    });
    ideia.definirId(4);

    const observacao = ideia.adicionarObservacao({
      dataObservacao: new Date('2026-06-12T00:00:00.000Z'),
      observacao: 'Observacao valida',
      reResponsavelAvaliacao: '999',
    });

    expect(observacao.ideiaId).toBe(4);
    expect(ideia.observacoes).toHaveLength(1);
  });

  it('deve falhar ao acessar id de ideia ainda nao identificada', () => {
    const ideia = Ideia.criar({
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
    });

    expect(() => ideia.id).toThrow('Ideia sem identificador definido.');
  });

  it('deve construir erros de dominio especializados', () => {
    const erroBase = new DomainError('Falha generica');
    const erroNaoEncontrada = new IdeiaNaoEncontradaError(9);
    const erroAindaNaoClassificada = new IdeiaAindaNaoClassificadaError(9);
    const erroAtualizacao = new DadosAtualizacaoIdeiaInvalidosError();

    expect(erroBase.name).toBe('DomainError');
    expect(erroNaoEncontrada.message).toBe('Ideia 9 não encontrada.');
    expect(erroAindaNaoClassificada.message).toBe('Ideia 9 ainda não possui classificação.');
    expect(erroAtualizacao.message).toBe(
      'Informe ao menos um campo válido para atualizar a ideia.',
    );
  });
});
