export interface IdeiaModel {
  id: number;
  reAutor: string;
  oQuePodeSerMelhorado: string;
  comoEFeitoHoje: string;
  comoPodeSerMelhorado: string;
  qualBeneficio: string;
  dataRegistro: Date;
}

export interface IdeiaCompletaModel extends IdeiaModel {
  observacoes: import('./observacao.model').ObservacaoModel[];
  classificacao: import('./classificacao.model').ClassificacaoModel | null;
}
