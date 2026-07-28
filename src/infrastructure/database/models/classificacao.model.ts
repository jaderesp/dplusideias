export type ResultadoClassificacaoModel = 'CANCELADA' | 'IMPLANTADA';

export interface ClassificacaoModel {
  id: number;
  ideiaId: number;
  dataClassificacao: Date;
  resultado: ResultadoClassificacaoModel;
  parecer: string;
  reResponsavelClassificacao: string;
}
