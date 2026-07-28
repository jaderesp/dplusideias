import { Inject, Injectable } from '@nestjs/common';

import { Classificacao } from '../../domain/entities/classificacao.entity';
import {
  IdeiaAindaNaoClassificadaError,
  IdeiaNaoEncontradaError,
} from '../../domain/errors/domain-errors';
import { IDEIA_REPOSITORY, IdeiaRepository } from '../repositories/ideia.repository';

@Injectable()
export class ObterClassificacaoUseCase {
  constructor(
    @Inject(IDEIA_REPOSITORY)
    private readonly ideiaRepository: IdeiaRepository,
  ) {}

  async execute(id: number): Promise<Classificacao> {
    const ideia = await this.ideiaRepository.buscarPorId(id);

    if (!ideia) {
      throw new IdeiaNaoEncontradaError(id);
    }

    if (!ideia.classificacao) {
      throw new IdeiaAindaNaoClassificadaError(id);
    }

    return ideia.classificacao;
  }
}
