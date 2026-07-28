import { ResultadoClassificacao } from '../../../domain/entities/classificacao.entity';
import { StatusIdeia } from '../../../domain/entities/ideia.entity';

export interface IdeiaResumoDto {
  id: number;
  codigo: string;
  reAutor: string;
  oQuePodeSerMelhorado: string;
  status: StatusIdeia;
  dataRegistro: string;
}

export interface ObservacaoDto {
  id: number;
  dataObservacao: string;
  observacao: string;
  reResponsavelAvaliacao: string;
}

export interface ClassificacaoDto {
  dataClassificacao: string;
  resultado: ResultadoClassificacao;
  parecer: string;
  reResponsavelClassificacao: string;
}

export interface IdeiaDetalhesDto {
  id: number;
  codigo: string;
  reAutor: string;
  oQuePodeSerMelhorado: string;
  comoEFeitoHoje: string;
  comoPodeSerMelhorado: string;
  qualBeneficio: string;
  dataRegistro: string;
  status: StatusIdeia;
  observacoes: ObservacaoDto[];
  classificacao: ClassificacaoDto | null;
}

export interface ListaPaginadaIdeiasDto {
  data: IdeiaResumoDto[];
  page: number;
  limit: number;
  total: number;
}
