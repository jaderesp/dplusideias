import { Inject, Injectable } from '@nestjs/common';

import {
  Classificacao,
  CriarClassificacaoProps,
} from '../../domain/entities/classificacao.entity';
import { IdeiaNaoEncontradaError } from '../../domain/errors/domain-errors';
import { IDEIA_REPOSITORY, IdeiaRepository } from '../repositories/ideia.repository';

export interface ClassificarIdeiaInput {
  dataClassificacao: string;
  resultado: CriarClassificacaoProps['resultado'];
  parecer: string;
  reResponsavelClassificacao: string;
}

@Injectable()
export class ClassificarIdeiaUseCase {
  constructor(
    @Inject(IDEIA_REPOSITORY)
    private readonly ideiaRepository: IdeiaRepository,
  ) {}

  async execute(id: number, input: ClassificarIdeiaInput): Promise<Classificacao> {
    const ideia = await this.ideiaRepository.buscarPorId(id);

    if (!ideia) {
      throw new IdeiaNaoEncontradaError(id);
    }

    const classificacao = ideia.classificar({
      dataClassificacao: new Date(`${input.dataClassificacao}T00:00:00.000Z`),
      resultado: input.resultado,
      parecer: input.parecer,
      reResponsavelClassificacao: input.reResponsavelClassificacao,
    });

    return this.ideiaRepository.salvarClassificacao(id, classificacao);
  }
}
