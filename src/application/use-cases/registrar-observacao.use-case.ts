import { Inject, Injectable } from '@nestjs/common';

import { Observacao } from '../../domain/entities/observacao.entity';
import { IdeiaNaoEncontradaError } from '../../domain/errors/domain-errors';
import { IDEIA_REPOSITORY, IdeiaRepository } from '../repositories/ideia.repository';

export interface RegistrarObservacaoInput {
  dataObservacao: string;
  observacao: string;
  reResponsavelAvaliacao: string;
}

@Injectable()
export class RegistrarObservacaoUseCase {
  constructor(
    @Inject(IDEIA_REPOSITORY)
    private readonly ideiaRepository: IdeiaRepository,
  ) {}

  async execute(id: number, input: RegistrarObservacaoInput): Promise<Observacao> {
    const ideia = await this.ideiaRepository.buscarPorId(id);

    if (!ideia) {
      throw new IdeiaNaoEncontradaError(id);
    }

    const observacao = ideia.adicionarObservacao({
      dataObservacao: new Date(`${input.dataObservacao}T00:00:00.000Z`),
      observacao: input.observacao,
      reResponsavelAvaliacao: input.reResponsavelAvaliacao,
    });

    return this.ideiaRepository.salvarObservacao(id, observacao);
  }
}
