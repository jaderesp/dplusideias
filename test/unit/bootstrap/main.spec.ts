describe('main bootstrap', () => {
  function buildSwaggerMock(createDocument = jest.fn(), setup = jest.fn()) {
    const noopDecorator = () => () => undefined;

    class DocumentBuilderMock {
      setTitle() {
        return this;
      }
      setDescription() {
        return this;
      }
      setVersion() {
        return this;
      }
      addTag() {
        return this;
      }
      build() {
        return { title: 'D+Ideias API' };
      }
    }

    return {
      DocumentBuilder: DocumentBuilderMock,
      SwaggerModule: {
        createDocument,
        setup,
      },
      ApiProperty: noopDecorator,
      ApiPropertyOptional: noopDecorator,
      ApiTags: noopDecorator,
      ApiOkResponse: noopDecorator,
      ApiCreatedResponse: noopDecorator,
      ApiBadRequestResponse: noopDecorator,
      ApiConflictResponse: noopDecorator,
      ApiNotFoundResponse: noopDecorator,
      ApiOperation: noopDecorator,
      ApiParam: noopDecorator,
    };
  }

  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    delete process.env.PORT;
  });

  it('deve iniciar a aplicacao com porta padrão 3000', async () => {
    const appMock = {
      setGlobalPrefix: jest.fn(),
      useGlobalPipes: jest.fn(),
      useGlobalFilters: jest.fn(),
      listen: jest.fn().mockResolvedValue(undefined),
    };
    const createDocument = jest.fn().mockReturnValue({ openapi: '3.0.0' });
    const setup = jest.fn();

    jest.doMock('@nestjs/core', () => ({
      NestFactory: {
        create: jest.fn().mockResolvedValue(appMock),
      },
    }));
    jest.doMock('@nestjs/swagger', () => buildSwaggerMock(createDocument, setup));

    await import('../../../src/main');

    expect(appMock.setGlobalPrefix).toHaveBeenCalledWith('api', {
      exclude: [{ path: 'health', method: 0 }],
    });
    expect(appMock.useGlobalPipes).toHaveBeenCalledTimes(1);
    expect(appMock.useGlobalFilters).toHaveBeenCalledTimes(1);
    expect(createDocument).toHaveBeenCalledTimes(1);
    expect(setup).toHaveBeenCalledWith(
      'docs',
      appMock,
      { openapi: '3.0.0' },
      {
        customSiteTitle: 'D+Ideias API Docs',
      },
    );
    expect(appMock.listen).toHaveBeenCalledWith(3000);
  });

  it('deve iniciar a aplicacao com porta definida no ambiente', async () => {
    process.env.PORT = '4567';

    const appMock = {
      setGlobalPrefix: jest.fn(),
      useGlobalPipes: jest.fn(),
      useGlobalFilters: jest.fn(),
      listen: jest.fn().mockResolvedValue(undefined),
    };

    jest.doMock('@nestjs/core', () => ({
      NestFactory: {
        create: jest.fn().mockResolvedValue(appMock),
      },
    }));
    jest.doMock('@nestjs/swagger', () =>
      buildSwaggerMock(jest.fn().mockReturnValue({ openapi: '3.0.0' }), jest.fn()),
    );

    await import('../../../src/main');

    expect(appMock.listen).toHaveBeenCalledWith(4567);
  });
});
