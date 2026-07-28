import {
  Classificacao,
  CriarClassificacaoProps,
  ResultadoClassificacao,
} from './classificacao.entity';
import { CriarObservacaoProps, Observacao } from './observacao.entity';
import {
  DadosAtualizacaoIdeiaInvalidosError,
  IdeiaJaClassificadaError,
} from '../errors/domain-errors';

export type StatusIdeia = 'EM_AVALIACAO' | ResultadoClassificacao;

export interface CriarIdeiaProps {
  reAutor: string;
  oQuePodeSerMelhorado: string;
  comoEFeitoHoje: string;
  comoPodeSerMelhorado: string;
  qualBeneficio: string;
  dataRegistro: Date;
}

export interface ReconstituirIdeiaProps extends CriarIdeiaProps {
  id: number;
  observacoes?: Observacao[];
  classificacao?: Classificacao | null;
}

export interface DadosAtualizaveisIdeia {
  oQuePodeSerMelhorado?: string;
  comoEFeitoHoje?: string;
  comoPodeSerMelhorado?: string;
  qualBeneficio?: string;
}

export class Ideia {
  private constructor(
    private idInterno: number | null,
    private reAutorInterno: string,
    private oQuePodeSerMelhoradoInterno: string,
    private comoEFeitoHojeInterno: string,
    private comoPodeSerMelhoradoInterno: string,
    private qualBeneficioInterno: string,
    private dataRegistroInterna: Date,
    private observacoesInternas: Observacao[],
    private classificacaoInterna: Classificacao | null,
  ) {}

  static criar(props: CriarIdeiaProps): Ideia {
    return new Ideia(
      null,
      props.reAutor,
      props.oQuePodeSerMelhorado,
      props.comoEFeitoHoje,
      props.comoPodeSerMelhorado,
      props.qualBeneficio,
      props.dataRegistro,
      [],
      null,
    );
  }

  static reconstituir(props: ReconstituirIdeiaProps): Ideia {
    return new Ideia(
      props.id,
      props.reAutor,
      props.oQuePodeSerMelhorado,
      props.comoEFeitoHoje,
      props.comoPodeSerMelhorado,
      props.qualBeneficio,
      props.dataRegistro,
      props.observacoes ?? [],
      props.classificacao ?? null,
    );
  }

  definirId(id: number): void {
    this.idInterno = id;
  }

  estaClassificada(): boolean {
    return this.classificacaoInterna !== null;
  }

  atualizarDados(dados: DadosAtualizaveisIdeia): void {
    if (this.estaClassificada()) {
      throw new IdeiaJaClassificadaError(this.id);
    }

    const camposValidos = Object.values(dados).some((valor) => typeof valor === 'string');
    if (!camposValidos) {
      throw new DadosAtualizacaoIdeiaInvalidosError();
    }

    this.oQuePodeSerMelhoradoInterno =
      dados.oQuePodeSerMelhorado ?? this.oQuePodeSerMelhoradoInterno;
    this.comoEFeitoHojeInterno = dados.comoEFeitoHoje ?? this.comoEFeitoHojeInterno;
    this.comoPodeSerMelhoradoInterno =
      dados.comoPodeSerMelhorado ?? this.comoPodeSerMelhoradoInterno;
    this.qualBeneficioInterno = dados.qualBeneficio ?? this.qualBeneficioInterno;
  }

  adicionarObservacao(dados: CriarObservacaoProps): Observacao {
    if (this.estaClassificada()) {
      throw new IdeiaJaClassificadaError(this.id);
    }

    const observacao = Observacao.criar(this.id, dados);
    this.observacoesInternas.push(observacao);
    return observacao;
  }

  classificar(dados: CriarClassificacaoProps): Classificacao {
    if (this.estaClassificada()) {
      throw new IdeiaJaClassificadaError(this.id);
    }

    const classificacao = Classificacao.criar(this.id, dados);
    this.classificacaoInterna = classificacao;
    return classificacao;
  }

  getStatus(): StatusIdeia {
    if (!this.classificacaoInterna) {
      return 'EM_AVALIACAO';
    }

    return this.classificacaoInterna.resultado;
  }

  get codigo(): string {
    return `Ideia ${this.id}`;
  }

  get id(): number {
    if (this.idInterno === null) {
      throw new Error('Ideia sem identificador definido.');
    }

    return this.idInterno;
  }

  get reAutor(): string {
    return this.reAutorInterno;
  }

  get oQuePodeSerMelhorado(): string {
    return this.oQuePodeSerMelhoradoInterno;
  }

  get comoEFeitoHoje(): string {
    return this.comoEFeitoHojeInterno;
  }

  get comoPodeSerMelhorado(): string {
    return this.comoPodeSerMelhoradoInterno;
  }

  get qualBeneficio(): string {
    return this.qualBeneficioInterno;
  }

  get dataRegistro(): Date {
    return this.dataRegistroInterna;
  }

  get observacoes(): Observacao[] {
    return [...this.observacoesInternas];
  }

  get classificacao(): Classificacao | null {
    return this.classificacaoInterna;
  }
}
