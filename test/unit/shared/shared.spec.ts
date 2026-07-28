import 'reflect-metadata';

import { HttpStatus } from '@nestjs/common';
import { MODULE_METADATA } from '@nestjs/common/constants';

import { ConfigModule } from '../../../src/shared/config/config.module';
import { validateEnv } from '../../../src/shared/config/env.validation';
import { DomainExceptionFilter } from '../../../src/shared/filters/domain-exception.filter';
import { LoggerModule } from '../../../src/shared/logger/logger.module';
import {
  DadosAtualizacaoIdeiaInvalidosError,
  DomainError,
  IdeiaAindaNaoClassificadaError,
  IdeiaJaClassificadaError,
  IdeiaNaoEncontradaError,
} from '../../../src/domain/errors/domain-errors';

describe('Arquivos shared', () => {
  it('deve validar environment variables com sucesso e falha', () => {
    const validado = validateEnv({
      DATABASE_URL: 'mysql://dideias:dideias@localhost:3306/dideias',
      PORT: '3000',
      LOG_LEVEL: 'debug',
    });

    expect(validado.PORT).toBe(3000);
    expect(validado.LOG_LEVEL).toBe('debug');
    expect(() => validateEnv({ PORT: '3000' })).toThrow('Variáveis de ambiente inválidas');
  });

  it('deve mapear erros de dominio para respostas HTTP', () => {
    const status = jest.fn().mockReturnThis();
    const json = jest.fn();
    const response = { status, json };
    const host = {
      switchToHttp: () => ({
        getResponse: () => response,
      }),
    } as any;
    const filter = new DomainExceptionFilter();

    filter.catch(new IdeiaNaoEncontradaError(1), host);
    expect(status).toHaveBeenLastCalledWith(HttpStatus.NOT_FOUND);
    expect(json).toHaveBeenLastCalledWith({
      error: 'IDEIA_NAO_ENCONTRADA',
      message: 'Ideia 1 não encontrada.',
    });

    filter.catch(new IdeiaAindaNaoClassificadaError(1), host);
    expect(status).toHaveBeenLastCalledWith(HttpStatus.NOT_FOUND);

    filter.catch(new IdeiaJaClassificadaError(1), host);
    expect(status).toHaveBeenLastCalledWith(HttpStatus.CONFLICT);

    filter.catch(new DadosAtualizacaoIdeiaInvalidosError(), host);
    expect(status).toHaveBeenLastCalledWith(HttpStatus.BAD_REQUEST);

    filter.catch(new DomainError('Falha genérica'), host);
    expect(status).toHaveBeenLastCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenLastCalledWith({
      error: 'ERRO_DE_DOMINIO',
      message: 'Falha genérica',
    });
  });

  it('deve registrar metadados dos modulos de config e logger', async () => {
    const importsConfig = Reflect.getMetadata(MODULE_METADATA.IMPORTS, ConfigModule);
    const exportsConfig = Reflect.getMetadata(MODULE_METADATA.EXPORTS, ConfigModule);

    expect(importsConfig).toHaveLength(1);
    expect(exportsConfig).toHaveLength(1);

    const originalLevel = process.env.LOG_LEVEL;
    delete process.env.LOG_LEVEL;
    jest.resetModules();

    const loggerWithoutEnv = await import('../../../src/shared/logger/logger.module');
    const importsWithoutEnv = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      loggerWithoutEnv.LoggerModule,
    );

    process.env.LOG_LEVEL = 'warn';
    jest.resetModules();

    const loggerWithEnv = await import('../../../src/shared/logger/logger.module');
    const importsWithEnv = Reflect.getMetadata(MODULE_METADATA.IMPORTS, loggerWithEnv.LoggerModule);

    expect(importsWithoutEnv).toHaveLength(1);
    expect(importsWithEnv).toHaveLength(1);

    if (originalLevel === undefined) {
      delete process.env.LOG_LEVEL;
    } else {
      process.env.LOG_LEVEL = originalLevel;
    }

    expect(LoggerModule).toBeDefined();
  });
});
