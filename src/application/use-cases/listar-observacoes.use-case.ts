import { Inject, Injectable } from '@nestjs/common';

import { Observacao } from '../../domain/entities/observacao.entity';
import { IdeiaNaoEncontradaError } from '../../domain/errors/domain-errors';
import { IDEIA_REPOSITORY, IdeiaRepository } from '../repositories/ideia.repository';

@Injectable()
export class ListarObservacoesUseCase {
  constructor(
    @Inject(IDEIA_REPOSITORY)
    private readonly ideiaRepository: IdeiaRepository,
  ) {}

  async execute(id: number): Promise<Observacao[]> {
    const ideia = await this.ideiaRepository.buscarPorId(id);

    if (!ideia) {
      throw new IdeiaNaoEncontradaError(id);
    }

    return ideia.observacoes;
  }
}
