import { Inject, Injectable } from '@nestjs/common';

import { Ideia } from '../../domain/entities/ideia.entity';
import { IdeiaNaoEncontradaError } from '../../domain/errors/domain-errors';
import { IDEIA_REPOSITORY, IdeiaRepository } from '../repositories/ideia.repository';

@Injectable()
export class ObterDetalhesIdeiaUseCase {
  constructor(
    @Inject(IDEIA_REPOSITORY)
    private readonly ideiaRepository: IdeiaRepository,
  ) {}

  async execute(id: number): Promise<Ideia> {
    const ideia = await this.ideiaRepository.buscarPorId(id);

    if (!ideia) {
      throw new IdeiaNaoEncontradaError(id);
    }

    return ideia;
  }
}
