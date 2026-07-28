import { Inject, Injectable } from '@nestjs/common';

import { Ideia } from '../../domain/entities/ideia.entity';
import { IdeiaNaoEncontradaError } from '../../domain/errors/domain-errors';
import { IDEIA_REPOSITORY, IdeiaRepository } from '../repositories/ideia.repository';

export interface AtualizarIdeiaInput {
  oQuePodeSerMelhorado?: string;
  comoEFeitoHoje?: string;
  comoPodeSerMelhorado?: string;
  qualBeneficio?: string;
}

@Injectable()
export class AtualizarIdeiaUseCase {
  constructor(
    @Inject(IDEIA_REPOSITORY)
    private readonly ideiaRepository: IdeiaRepository,
  ) {}

  async execute(id: number, input: AtualizarIdeiaInput): Promise<Ideia> {
    const ideia = await this.ideiaRepository.buscarPorId(id);

    if (!ideia) {
      throw new IdeiaNaoEncontradaError(id);
    }

    ideia.atualizarDados(input);
    return this.ideiaRepository.atualizar(ideia);
  }
}
