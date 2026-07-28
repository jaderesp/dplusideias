import { Injectable } from '@nestjs/common';

import { Classificacao } from '../../domain/entities/classificacao.entity';
import { Ideia } from '../../domain/entities/ideia.entity';
import { Observacao } from '../../domain/entities/observacao.entity';
import {
  AtualizarIdeiaInput,
  AtualizarIdeiaUseCase,
} from '../use-cases/atualizar-ideia.use-case';
import {
  ClassificarIdeiaInput,
  ClassificarIdeiaUseCase,
} from '../use-cases/classificar-ideia.use-case';
import { CriarIdeiaInput, CriarIdeiaUseCase } from '../use-cases/criar-ideia.use-case';
import { ListarIdeiasInput, ListarIdeiasUseCase } from '../use-cases/listar-ideias.use-case';
import { ListarObservacoesUseCase } from '../use-cases/listar-observacoes.use-case';
import { ObterClassificacaoUseCase } from '../use-cases/obter-classificacao.use-case';
import { ObterDetalhesIdeiaUseCase } from '../use-cases/obter-detalhes-ideia.use-case';
import {
  RegistrarObservacaoInput,
  RegistrarObservacaoUseCase,
} from '../use-cases/registrar-observacao.use-case';
import { ListarIdeiasResult } from '../repositories/ideia.repository';

@Injectable()
export class IdeiaFacade {
  constructor(
    private readonly criarIdeiaUseCase: CriarIdeiaUseCase,
    private readonly listarIdeiasUseCase: ListarIdeiasUseCase,
    private readonly obterDetalhesIdeiaUseCase: ObterDetalhesIdeiaUseCase,
    private readonly atualizarIdeiaUseCase: AtualizarIdeiaUseCase,
    private readonly classificarIdeiaUseCase: ClassificarIdeiaUseCase,
    private readonly obterClassificacaoUseCase: ObterClassificacaoUseCase,
    private readonly registrarObservacaoUseCase: RegistrarObservacaoUseCase,
    private readonly listarObservacoesUseCase: ListarObservacoesUseCase,
  ) {}

  criar(input: CriarIdeiaInput): Promise<Ideia> {
    return this.criarIdeiaUseCase.execute(input);
  }

  listar(input: ListarIdeiasInput): Promise<ListarIdeiasResult> {
    return this.listarIdeiasUseCase.execute(input);
  }

  obterDetalhes(id: number): Promise<Ideia> {
    return this.obterDetalhesIdeiaUseCase.execute(id);
  }

  atualizar(id: number, input: AtualizarIdeiaInput): Promise<Ideia> {
    return this.atualizarIdeiaUseCase.execute(id, input);
  }

  classificar(id: number, input: ClassificarIdeiaInput): Promise<Classificacao> {
    return this.classificarIdeiaUseCase.execute(id, input);
  }

  obterClassificacao(id: number): Promise<Classificacao> {
    return this.obterClassificacaoUseCase.execute(id);
  }

  registrarObservacao(id: number, input: RegistrarObservacaoInput): Promise<Observacao> {
    return this.registrarObservacaoUseCase.execute(id, input);
  }

  listarObservacoes(id: number): Promise<Observacao[]> {
    return this.listarObservacoesUseCase.execute(id);
  }
}
