import { Module } from '@nestjs/common';

import { AtualizarIdeiaUseCase } from '../../../application/use-cases/atualizar-ideia.use-case';
import { ClassificarIdeiaUseCase } from '../../../application/use-cases/classificar-ideia.use-case';
import { CriarIdeiaUseCase } from '../../../application/use-cases/criar-ideia.use-case';
import { ListarIdeiasUseCase } from '../../../application/use-cases/listar-ideias.use-case';
import { ListarObservacoesUseCase } from '../../../application/use-cases/listar-observacoes.use-case';
import { ObterClassificacaoUseCase } from '../../../application/use-cases/obter-classificacao.use-case';
import { ObterDetalhesIdeiaUseCase } from '../../../application/use-cases/obter-detalhes-ideia.use-case';
import { RegistrarObservacaoUseCase } from '../../../application/use-cases/registrar-observacao.use-case';
import { IdeiaFacade } from '../../../application/facades/ideia.facade';
import { IDEIA_REPOSITORY } from '../../../application/repositories/ideia.repository';
import { PrismaIdeiaRepository } from '../../database/repositories/prisma-ideia.repository';
import { ClassificacaoController } from './classificacao.controller';
import { IdeiasController } from './ideias.controller';
import { ObservacoesController } from './observacoes.controller';

@Module({
  controllers: [IdeiasController, ObservacoesController, ClassificacaoController],
  providers: [
    IdeiaFacade,
    CriarIdeiaUseCase,
    AtualizarIdeiaUseCase,
    ListarIdeiasUseCase,
    ObterDetalhesIdeiaUseCase,
    RegistrarObservacaoUseCase,
    ListarObservacoesUseCase,
    ClassificarIdeiaUseCase,
    ObterClassificacaoUseCase,
    { provide: IDEIA_REPOSITORY, useClass: PrismaIdeiaRepository },
  ],
})
export class IdeiasModule {}
