export enum ResultadoClassificacao {
  CANCELADA = 'CANCELADA',
  IMPLANTADA = 'IMPLANTADA',
}

export interface CriarClassificacaoProps {
  dataClassificacao: Date;
  resultado: ResultadoClassificacao;
  parecer: string;
  reResponsavelClassificacao: string;
}

export interface ClassificacaoProps extends CriarClassificacaoProps {
  id?: number;
  ideiaId: number;
}

export class Classificacao {
  private constructor(private readonly props: ClassificacaoProps) {}

  static criar(ideiaId: number, props: CriarClassificacaoProps): Classificacao {
    return new Classificacao({
      ideiaId,
      dataClassificacao: props.dataClassificacao,
      resultado: props.resultado,
      parecer: props.parecer,
      reResponsavelClassificacao: props.reResponsavelClassificacao,
    });
  }

  static reconstituir(props: ClassificacaoProps): Classificacao {
    return new Classificacao(props);
  }

  get id(): number | undefined {
    return this.props.id;
  }

  get ideiaId(): number {
    return this.props.ideiaId;
  }

  get dataClassificacao(): Date {
    return this.props.dataClassificacao;
  }

  get resultado(): ResultadoClassificacao {
    return this.props.resultado;
  }

  get parecer(): string {
    return this.props.parecer;
  }

  get reResponsavelClassificacao(): string {
    return this.props.reResponsavelClassificacao;
  }

  toPrimitives(): ClassificacaoProps {
    return { ...this.props };
  }
}
