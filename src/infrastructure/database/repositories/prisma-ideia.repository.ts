import { Injectable } from '@nestjs/common';
import { Prisma, ResultadoClassificacao } from '@prisma/client';

import {
  Classificacao,
  ResultadoClassificacao as ResultadoClassificacaoDomain,
} from '../../../domain/entities/classificacao.entity';
import { Ideia, StatusIdeia } from '../../../domain/entities/ideia.entity';
import { Observacao } from '../../../domain/entities/observacao.entity';
import { IdeiaJaClassificadaError } from '../../../domain/errors/domain-errors';
import {
  IdeiaRepository,
  ListarIdeiasParams,
  ListarIdeiasResult,
} from '../../../application/repositories/ideia.repository';
import { IdeiaCompletaModel } from '../models/ideia.model';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaIdeiaRepository implements IdeiaRepository {
  constructor(private readonly prisma: PrismaService) {}

  async criar(ideia: Ideia): Promise<Ideia> {
    const criada = await this.prisma.ideia.create({
      data: {
        reAutor: ideia.reAutor,
        oQuePodeSerMelhorado: ideia.oQuePodeSerMelhorado,
        comoEFeitoHoje: ideia.comoEFeitoHoje,
        comoPodeSerMelhorado: ideia.comoPodeSerMelhorado,
        qualBeneficio: ideia.qualBeneficio,
        dataRegistro: ideia.dataRegistro,
      },
      include: {
        observacoes: true,
        classificacao: true,
      },
    });

    return this.toDomain(criada);
  }

  async buscarPorId(id: number): Promise<Ideia | null> {
    const ideia = await this.prisma.ideia.findUnique({
      where: { id },
      include: {
        observacoes: {
          orderBy: { id: 'asc' },
        },
        classificacao: true,
      },
    });

    return ideia ? this.toDomain(ideia) : null;
  }

  async listar(params: ListarIdeiasParams): Promise<ListarIdeiasResult> {
    const where = this.buildWhere(params.status);
    const skip = (params.page - 1) * params.limit;

    const [ideias, total] = await this.prisma.$transaction([
      this.prisma.ideia.findMany({
        where,
        orderBy: { id: 'asc' },
        skip,
        take: params.limit,
        include: {
          observacoes: false,
          classificacao: true,
        },
      }),
      this.prisma.ideia.count({ where }),
    ]);

    return {
      data: ideias.map((ideia) =>
        this.toDomain({
          ...ideia,
          observacoes: [],
        }),
      ),
      page: params.page,
      limit: params.limit,
      total,
    };
  }

  async atualizar(ideia: Ideia): Promise<Ideia> {
    const atualizada = await this.prisma.ideia.update({
      where: { id: ideia.id },
      data: {
        oQuePodeSerMelhorado: ideia.oQuePodeSerMelhorado,
        comoEFeitoHoje: ideia.comoEFeitoHoje,
        comoPodeSerMelhorado: ideia.comoPodeSerMelhorado,
        qualBeneficio: ideia.qualBeneficio,
      },
      include: {
        observacoes: {
          orderBy: { id: 'asc' },
        },
        classificacao: true,
      },
    });

    return this.toDomain(atualizada);
  }

  async salvarObservacao(ideiaId: number, observacao: Observacao): Promise<Observacao> {
    const criada = await this.prisma.observacao.create({
      data: {
        ideiaId,
        dataObservacao: observacao.dataObservacao,
        observacao: observacao.observacao,
        reResponsavelAvaliacao: observacao.reResponsavelAvaliacao,
      },
    });

    return Observacao.reconstituir({
      id: criada.id,
      ideiaId: criada.ideiaId,
      dataObservacao: criada.dataObservacao,
      observacao: criada.observacao,
      reResponsavelAvaliacao: criada.reResponsavelAvaliacao,
    });
  }

  async salvarClassificacao(ideiaId: number, classificacao: Classificacao): Promise<Classificacao> {
    try {
      const criada = await this.prisma.classificacao.create({
        data: {
          ideiaId,
          dataClassificacao: classificacao.dataClassificacao,
          resultado: classificacao.resultado as ResultadoClassificacao,
          parecer: classificacao.parecer,
          reResponsavelClassificacao: classificacao.reResponsavelClassificacao,
        },
      });

      return Classificacao.reconstituir({
        id: criada.id,
        ideiaId: criada.ideiaId,
        dataClassificacao: criada.dataClassificacao,
        resultado: this.toResultadoDomain(criada.resultado),
        parecer: criada.parecer,
        reResponsavelClassificacao: criada.reResponsavelClassificacao,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new IdeiaJaClassificadaError(ideiaId);
      }

      throw error;
    }
  }

  private buildWhere(status?: StatusIdeia): Prisma.IdeiaWhereInput {
    if (!status) {
      return {};
    }

    if (status === 'EM_AVALIACAO') {
      return { classificacao: null };
    }

    return {
      classificacao: {
        is: {
          resultado: status,
        },
      },
    };
  }

  private toDomain(ideia: IdeiaCompletaModel): Ideia {
    return Ideia.reconstituir({
      id: ideia.id,
      reAutor: ideia.reAutor,
      oQuePodeSerMelhorado: ideia.oQuePodeSerMelhorado,
      comoEFeitoHoje: ideia.comoEFeitoHoje,
      comoPodeSerMelhorado: ideia.comoPodeSerMelhorado,
      qualBeneficio: ideia.qualBeneficio,
      dataRegistro: ideia.dataRegistro,
      observacoes: ideia.observacoes.map((observacao) =>
        Observacao.reconstituir({
          id: observacao.id,
          ideiaId: observacao.ideiaId,
          dataObservacao: observacao.dataObservacao,
          observacao: observacao.observacao,
          reResponsavelAvaliacao: observacao.reResponsavelAvaliacao,
        }),
      ),
      classificacao: ideia.classificacao
        ? Classificacao.reconstituir({
            id: ideia.classificacao.id,
            ideiaId: ideia.classificacao.ideiaId,
            dataClassificacao: ideia.classificacao.dataClassificacao,
            resultado: this.toResultadoDomain(ideia.classificacao.resultado),
            parecer: ideia.classificacao.parecer,
            reResponsavelClassificacao: ideia.classificacao.reResponsavelClassificacao,
          })
        : null,
    });
  }

  private toResultadoDomain(resultado: ResultadoClassificacao): ResultadoClassificacaoDomain {
    return resultado === ResultadoClassificacao.CANCELADA
      ? ResultadoClassificacaoDomain.CANCELADA
      : ResultadoClassificacaoDomain.IMPLANTADA;
  }
}
