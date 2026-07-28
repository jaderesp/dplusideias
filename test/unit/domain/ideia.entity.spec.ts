import { Ideia } from '../../../src/domain/entities/ideia.entity';
import { ResultadoClassificacao } from '../../../src/domain/entities/classificacao.entity';
import { IdeiaJaClassificadaError } from '../../../src/domain/errors/domain-errors';

describe('Ideia', () => {
  function criarIdeia(): Ideia {
    const ideia = Ideia.criar({
      reAutor: '12345',
      oQuePodeSerMelhorado: 'Tempo de atendimento',
      comoEFeitoHoje: 'Atendimento por e-mail',
      comoPodeSerMelhorado: 'Uso de ferramenta com SLA',
      qualBeneficio: 'Redução do tempo médio',
      dataRegistro: new Date('2026-06-10T00:00:00.000Z'),
    });

    ideia.definirId(1);
    return ideia;
  }

  it('deve iniciar em avaliacao', () => {
    const ideia = criarIdeia();

    expect(ideia.getStatus()).toBe('EM_AVALIACAO');
  });

  it('deve refletir o resultado apos classificar', () => {
    const ideia = criarIdeia();

    ideia.classificar({
      dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
      resultado: ResultadoClassificacao.IMPLANTADA,
      parecer: 'Aplicada com sucesso',
      reResponsavelClassificacao: '999',
    });

    expect(ideia.getStatus()).toBe('IMPLANTADA');
  });

  it('deve impedir atualizacao apos classificacao', () => {
    const ideia = criarIdeia();
    ideia.classificar({
      dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
      resultado: ResultadoClassificacao.CANCELADA,
      parecer: 'Sem viabilidade',
      reResponsavelClassificacao: '999',
    });

    expect(() =>
      ideia.atualizarDados({
        qualBeneficio: 'Novo texto',
      }),
    ).toThrow(IdeiaJaClassificadaError);
  });

  it('deve impedir observacao apos classificacao', () => {
    const ideia = criarIdeia();
    ideia.classificar({
      dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
      resultado: ResultadoClassificacao.CANCELADA,
      parecer: 'Sem viabilidade',
      reResponsavelClassificacao: '999',
    });

    expect(() =>
      ideia.adicionarObservacao({
        dataObservacao: new Date('2026-06-12T00:00:00.000Z'),
        observacao: 'Observacao tardia',
        reResponsavelAvaliacao: '999',
      }),
    ).toThrow(IdeiaJaClassificadaError);
  });

  it('deve impedir segunda classificacao', () => {
    const ideia = criarIdeia();
    ideia.classificar({
      dataClassificacao: new Date('2026-06-20T00:00:00.000Z'),
      resultado: ResultadoClassificacao.IMPLANTADA,
      parecer: 'Primeira classificacao',
      reResponsavelClassificacao: '999',
    });

    expect(() =>
      ideia.classificar({
        dataClassificacao: new Date('2026-06-21T00:00:00.000Z'),
        resultado: ResultadoClassificacao.CANCELADA,
        parecer: 'Segunda classificacao',
        reResponsavelClassificacao: '999',
      }),
    ).toThrow(IdeiaJaClassificadaError);
  });
});
