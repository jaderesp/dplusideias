import { Classificacao } from '../../../domain/entities/classificacao.entity';
import { Ideia } from '../../../domain/entities/ideia.entity';
import { Observacao } from '../../../domain/entities/observacao.entity';
import {
  ClassificacaoDto,
  IdeiaDetalhesDto,
  IdeiaResumoDto,
  ObservacaoDto,
} from './ideia-output.dto';

export function toIdeiaResumoDto(ideia: Ideia): IdeiaResumoDto {
  return {
    id: ideia.id,
    codigo: ideia.codigo,
    reAutor: ideia.reAutor,
    oQuePodeSerMelhorado: ideia.oQuePodeSerMelhorado,
    status: ideia.getStatus(),
    dataRegistro: toDateString(ideia.dataRegistro),
  };
}

export function toObservacaoDto(observacao: Observacao): ObservacaoDto {
  return {
    id: observacao.id ?? 0,
    dataObservacao: toDateString(observacao.dataObservacao),
    observacao: observacao.observacao,
    reResponsavelAvaliacao: observacao.reResponsavelAvaliacao,
  };
}

export function toClassificacaoDto(classificacao: Classificacao): ClassificacaoDto {
  return {
    dataClassificacao: toDateString(classificacao.dataClassificacao),
    resultado: classificacao.resultado,
    parecer: classificacao.parecer,
    reResponsavelClassificacao: classificacao.reResponsavelClassificacao,
  };
}

export function toIdeiaDetalhesDto(ideia: Ideia): IdeiaDetalhesDto {
  return {
    id: ideia.id,
    codigo: ideia.codigo,
    reAutor: ideia.reAutor,
    oQuePodeSerMelhorado: ideia.oQuePodeSerMelhorado,
    comoEFeitoHoje: ideia.comoEFeitoHoje,
    comoPodeSerMelhorado: ideia.comoPodeSerMelhorado,
    qualBeneficio: ideia.qualBeneficio,
    dataRegistro: toDateString(ideia.dataRegistro),
    status: ideia.getStatus(),
    observacoes: ideia.observacoes.map(toObservacaoDto),
    classificacao: ideia.classificacao ? toClassificacaoDto(ideia.classificacao) : null,
  };
}

function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}
