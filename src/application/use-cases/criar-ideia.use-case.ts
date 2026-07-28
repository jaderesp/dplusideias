import { Inject, Injectable } from '@nestjs/common';

import { Ideia } from '../../domain/entities/ideia.entity';
import { IDEIA_REPOSITORY, IdeiaRepository } from '../repositories/ideia.repository';

export interface CriarIdeiaInput {
  reAutor: string;
  oQuePodeSerMelhorado: string;
  comoEFeitoHoje: string;
  comoPodeSerMelhorado: string;
  qualBeneficio: string;
  dataRegistro: string;
}

@Injectable()
export class CriarIdeiaUseCase {
  constructor(
    @Inject(IDEIA_REPOSITORY)
    private readonly ideiaRepository: IdeiaRepository,
  ) {}

  async execute(input: CriarIdeiaInput): Promise<Ideia> {
    const ideia = Ideia.criar({
      reAutor: input.reAutor,
      oQuePodeSerMelhorado: input.oQuePodeSerMelhorado,
      comoEFeitoHoje: input.comoEFeitoHoje,
      comoPodeSerMelhorado: input.comoPodeSerMelhorado,
      qualBeneficio: input.qualBeneficio,
      dataRegistro: new Date(`${input.dataRegistro}T00:00:00.000Z`),
    });

    return this.ideiaRepository.criar(ideia);
  }
}
