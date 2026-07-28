export interface CriarObservacaoProps {
  dataObservacao: Date;
  observacao: string;
  reResponsavelAvaliacao: string;
}

export interface ObservacaoProps extends CriarObservacaoProps {
  id?: number;
  ideiaId: number;
}

export class Observacao {
  private constructor(private readonly props: ObservacaoProps) {}

  static criar(ideiaId: number, props: CriarObservacaoProps): Observacao {
    return new Observacao({
      ideiaId,
      dataObservacao: props.dataObservacao,
      observacao: props.observacao,
      reResponsavelAvaliacao: props.reResponsavelAvaliacao,
    });
  }

  static reconstituir(props: ObservacaoProps): Observacao {
    return new Observacao(props);
  }

  get id(): number | undefined {
    return this.props.id;
  }

  get ideiaId(): number {
    return this.props.ideiaId;
  }

  get dataObservacao(): Date {
    return this.props.dataObservacao;
  }

  get observacao(): string {
    return this.props.observacao;
  }

  get reResponsavelAvaliacao(): string {
    return this.props.reResponsavelAvaliacao;
  }

  toPrimitives(): ObservacaoProps {
    return { ...this.props };
  }
}
