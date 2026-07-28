import {
  toClassificacaoDto,
  toIdeiaDetalhesDto,
  toIdeiaResumoDto,
  toObservacaoDto,
} from '../../../src/infrastructure/controllers/dto/ideia.mapper';
import {
  Classificacao,
  ResultadoClassificacao,
} from '../../../src/domain/entities/classificacao.entity';
import { Ideia } from '../../../src/domain/entities/ideia.entity';
import { Observacao } from '../../../src/domain/entities/observacao.entity';

describe('Mapeadores de ideia', () => {
  it('deve mapear resumo, observacao e classificacao', () => {
    const observacao = Observacao.reconstituir({
      id: 1,
      ideiaId: 1,
      dataObservacao: new Date('2026-06-12T00:00:00.000Z'),
      observacao: 'Observacao valida',
      reResponsavelAvaliacao: '999',
    });
    const classificacao = Classificacao.reconstituir({
      id: 2,
      ideiaId: 1,
      dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
      resultado: ResultadoClassificacao.IMPLANTADA,
      parecer: 'Aplicada com sucesso',
      reResponsavelClassificacao: '888',
    });
    const ideia = Ideia.reconstituir({
      id: 1,
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
      observacoes: [observacao],
      classificacao,
    });

    expect(toIdeiaResumoDto(ideia)).toEqual({
      id: 1,
      codigo: 'Ideia 1',
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      status: ResultadoClassificacao.IMPLANTADA,
      dataRegistro: '2026-06-10',
    });
    expect(toObservacaoDto(observacao)).toEqual({
      id: 1,
      dataObservacao: '2026-06-12',
      observacao: 'Observacao valida',
      reResponsavelAvaliacao: '999',
    });
    expect(toClassificacaoDto(classificacao)).toEqual({
      dataClassificacao: '2026-06-20',
      resultado: ResultadoClassificacao.IMPLANTADA,
      parecer: 'Aplicada com sucesso',
      reResponsavelClassificacao: '888',
    });
    expect(toIdeiaDetalhesDto(ideia).classificacao).toEqual({
      dataClassificacao: '2026-06-20',
      resultado: ResultadoClassificacao.IMPLANTADA,
      parecer: 'Aplicada com sucesso',
      reResponsavelClassificacao: '888',
    });
  });

  it('deve mapear detalhes com classificacao nula e id de observacao indefinido', () => {
    const observacaoSemId = Observacao.criar(1, {
      dataObservacao: new Date('2026-06-12T00:00:00.000Z'),
      observacao: 'Observacao sem id',
      reResponsavelAvaliacao: '999',
    });
    const ideia = Ideia.reconstituir({
      id: 1,
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
      observacoes: [observacaoSemId],
      classificacao: null,
    });

    expect(toObservacaoDto(observacaoSemId).id).toBe(0);
    expect(toIdeiaDetalhesDto(ideia)).toEqual({
      id: 1,
      codigo: 'Ideia 1',
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por email',
      comoPodeSerMelhorado: 'Usar sistema com SLA',
      qualBeneficio: 'Reduzir tempo medio',
      dataRegistro: '2026-06-10',
      status: 'EM_AVALIACAO',
      observacoes: [
        {
          id: 0,
          dataObservacao: '2026-06-12',
          observacao: 'Observacao sem id',
          reResponsavelAvaliacao: '999',
        },
      ],
      classificacao: null,
    });
  });
});
