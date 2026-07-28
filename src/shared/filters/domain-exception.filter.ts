import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

import {
  DadosAtualizacaoIdeiaInvalidosError,
  DomainError,
  IdeiaAindaNaoClassificadaError,
  IdeiaJaClassificadaError,
  IdeiaNaoEncontradaError,
} from '../../domain/errors/domain-errors';

@Catch(DomainError)
export class DomainExceptionFilter implements ExceptionFilter {
  catch(exception: DomainError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status = this.resolveStatus(exception);

    response.status(status).json({
      error: this.resolveCode(exception),
      message: exception.message,
    });
  }

  private resolveStatus(exception: DomainError): number {
    if (
      exception instanceof IdeiaNaoEncontradaError ||
      exception instanceof IdeiaAindaNaoClassificadaError
    ) {
      return HttpStatus.NOT_FOUND;
    }

    if (exception instanceof IdeiaJaClassificadaError) {
      return HttpStatus.CONFLICT;
    }

    if (exception instanceof DadosAtualizacaoIdeiaInvalidosError) {
      return HttpStatus.BAD_REQUEST;
    }

    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private resolveCode(exception: DomainError): string {
    if (exception instanceof IdeiaNaoEncontradaError) {
      return 'IDEIA_NAO_ENCONTRADA';
    }
    if (exception instanceof IdeiaJaClassificadaError) {
      return 'IDEIA_JA_CLASSIFICADA';
    }
    if (exception instanceof IdeiaAindaNaoClassificadaError) {
      return 'IDEIA_AINDA_NAO_CLASSIFICADA';
    }
    if (exception instanceof DadosAtualizacaoIdeiaInvalidosError) {
      return 'DADOS_ATUALIZACAO_INVALIDOS';
    }
    return 'ERRO_DE_DOMINIO';
  }
}
