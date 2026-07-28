import { Classificacao } from '../../domain/entities/classificacao.entity';
import { Ideia, StatusIdeia } from '../../domain/entities/ideia.entity';
import { Observacao } from '../../domain/entities/observacao.entity';

export const IDEIA_REPOSITORY = Symbol('IDEIA_REPOSITORY');

export interface ListarIdeiasParams {
  status?: StatusIdeia;
  page: number;
  limit: number;
}

export interface ListarIdeiasResult {
  data: Ideia[];
  page: number;
  limit: number;
  total: number;
}

export interface IdeiaRepository {
  criar(ideia: Ideia): Promise<Ideia>;
  buscarPorId(id: number): Promise<Ideia | null>;
  listar(params: ListarIdeiasParams): Promise<ListarIdeiasResult>;
  atualizar(ideia: Ideia): Promise<Ideia>;
  salvarObservacao(ideiaId: number, observacao: Observacao): Promise<Observacao>;
  salvarClassificacao(ideiaId: number, classificacao: Classificacao): Promise<Classificacao>;
}
