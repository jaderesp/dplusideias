import { Inject, Injectable } from '@nestjs/common';

import { StatusIdeia } from '../../domain/entities/ideia.entity';
import {
  IDEIA_REPOSITORY,
  IdeiaRepository,
  ListarIdeiasResult,
} from '../repositories/ideia.repository';

export interface ListarIdeiasInput {
  status?: StatusIdeia;
  page?: number;
  limit?: number;
}

@Injectable()
export class ListarIdeiasUseCase {
  constructor(
    @Inject(IDEIA_REPOSITORY)
    private readonly ideiaRepository: IdeiaRepository,
  ) {}

  async execute(input: ListarIdeiasInput): Promise<ListarIdeiasResult> {
    return this.ideiaRepository.listar({
      status: input.status,
      page: input.page ?? 1,
      limit: input.limit ?? 20,
    });
  }
}
