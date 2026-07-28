# Plano de Implementação — Backend D+Ideias (MVP)

> Documento de referência para implementação via agente de IA. Este plano cobre **apenas o Backend** (API REST). Frontend e infraestrutura de containers são referenciados apenas onde impactam contratos do backend.

---

## 1. Contexto e Objetivo

Sistematizar, em um MVP, o processo hoje feito em planilha para o programa **D+Ideias**, sem autenticação/autorização. O sistema deve refletir fielmente as regras atuais da planilha, com destaque para a regra mais crítica do domínio:

> **Após receber uma classificação, a Ideia se torna imutável**: não pode mais ser atualizada, não podem ser registradas novas observações, e a classificação não pode ser alterada.

### Decisão de escopo (equilíbrio MVP vs. qualidade)

Vamos aplicar **arquitetura em camadas pragmática** (Domain / Application / Infrastructure / Presentation), com:

- **Domínio rico** (não anêmico): as regras de negócio (imutabilidade pós-classificação) vivem dentro da entidade `Ideia`, não espalhadas em controllers.
- **Sem hexagonal "por livro"**: nada de pastas `ports`, `adapters`, `use-case-output-ports`, event bus, CQRS. Interfaces de repositório existem (é o único "contrato" abstrato), porque isso é barato, idiomático em TS e facilita testes — mas não vamos além disso.
- **NestJS é usado pelo que ele já resolve nativamente**: DI, módulos, pipes de validação, exception filters. Isso significa que **não construímos nenhum mecanismo próprio de injeção de dependência** — usamos o container do Nest para resolver `use cases` e repositórios, o que já é o suficiente e evita reinventar a roda.
- **Domínio permanece framework-agnostic**: as entidades (`Ideia`, `Observacao`, `Classificacao`) e os erros de domínio não têm nenhum decorator do Nest (`@Injectable()`, etc.) nem dependem de nada do framework. Só a camada de aplicação/infraestrutura conhece o Nest.

---

## 2. Stack Tecnológica

| Camada | Escolha | Justificativa |
|---|---|---|
| Linguagem | **TypeScript** | Requisito diz "NodeJS"; TS é o padrão de mercado para demonstrar rigor em um teste sênior, com custo baixo de setup. |
| Framework HTTP | **NestJS 10** | DI e modularização nativas, `ValidationPipe` e `ExceptionFilter` prontos, testing module dedicado (`@nestjs/testing`). Reduz a quantidade de "cola" que teríamos que escrever à mão em Express, sem impor CQRS/event sourcing — usamos só Modules/Controllers/Providers, o essencial. |
| ORM / Data access | **Prisma** | Migrations versionadas, client tipado, produtividade alta, funciona bem com MariaDB. Facilita ao avaliador rodar o projeto (`prisma migrate deploy`). Integrado ao Nest via `PrismaModule` próprio (não existe pacote oficial — implementamos um `PrismaService` simples que estende `PrismaClient` e gerencia o ciclo de vida via `OnModuleInit`/`OnModuleDestroy`). |
| Banco de Dados | **MariaDB** | Das duas opções permitidas, é a mais simples de containerizar/rodar localmente sem licenciamento, e tem suporte de primeira classe no Prisma (provider `mysql`). |
| Validação de entrada | **class-validator + class-transformer** | Combinação idiomática do Nest: DTOs decorados (`@IsString()`, `@IsDateString()`, `@IsEnum()` etc.) validados automaticamente pelo `ValidationPipe` global — sem necessidade de schemas paralelos como Zod. |
| Testes | **Jest** (padrão do Nest CLI) | Testes unitários de domínio (regra de imutabilidade, sem Nest) + testes de use case/controller usando `Test.createTestingModule` com providers fake. Sem necessidade de subir banco real para rodar a suíte principal. |
| Logging | **pino** + `pino-http` | Log estruturado, baixo overhead, padrão em produção Node. |
| Containerização | **Docker + Docker Compose** | Serviço `db` (MariaDB) + serviço `backend`, conforme exigido. |
| Documentação da API | **`@nestjs/swagger` (opcional, nice-to-have)** | Gera OpenAPI automaticamente a partir dos DTOs já decorados com `class-validator` (`@ApiProperty()`), custo de implementação muito baixo dentro do Nest. Não é bloqueante. |

---

## 3. Modelagem de Domínio

### 3.1 Entidades e Agregado

`Ideia` é o **Aggregate Root**. `Observacao` e `Classificacao` só existem no contexto de uma `Ideia` e são carregadas/persistidas junto com ela.

```
Ideia (raiz do agregado)
 ├─ id: number                     (PK, auto-increment — também serve como identificador sequencial)
 ├─ reAutor: string
 ├─ oQuePodeSerMelhorado: string
 ├─ comoEFeitoHoje: string
 ├─ comoPodeSerMelhorado: string
 ├─ qualBeneficio: string
 ├─ dataRegistro: Date              (data informada manualmente — ver nota 3.4)
 ├─ observacoes: Observacao[]       (0..N)
 └─ classificacao: Classificacao | null   (0..1)

Observacao
 ├─ id: number
 ├─ ideiaId: number
 ├─ dataObservacao: Date
 ├─ observacao: string
 └─ reResponsavelAvaliacao: string

Classificacao
 ├─ id: number
 ├─ ideiaId: number (UNIQUE — 1:1)
 ├─ dataClassificacao: Date
 ├─ resultado: "CANCELADA" | "IMPLANTADA"
 ├─ parecer: string
 └─ reResponsavelClassificacao: string
```

### 3.2 Status derivado (não persistido como coluna própria)

`status` da Ideia é **calculado**, nunca setado diretamente:

- Sem `classificacao` → `EM_AVALIACAO`
- Com `classificacao.resultado = "CANCELADA"` → `CANCELADA`
- Com `classificacao.resultado = "IMPLANTADA"` → `IMPLANTADA`

Implementar como getter no domínio: `ideia.getStatus()`. Evita duplicação de dado / inconsistência.

### 3.3 Regras de negócio (invariantes) — onde vivem

Dentro da classe de domínio `Ideia`, métodos que **encapsulam** a regra, ao invés de checagem espalhada em controllers/use-cases:

```ts
class Ideia {
  estaClassificada(): boolean {
    return this.classificacao !== null;
  }

  atualizarDados(dados: DadosAtualizaveisIdeia): void {
    if (this.estaClassificada()) {
      throw new IdeiaJaClassificadaError(this.id);
    }
    this.oQuePodeSerMelhorado = dados.oQuePodeSerMelhorado ?? this.oQuePodeSerMelhorado;
    this.comoEFeitoHoje = dados.comoEFeitoHoje ?? this.comoEFeitoHoje;
    this.comoPodeSerMelhorado = dados.comoPodeSerMelhorado ?? this.comoPodeSerMelhorado;
    this.qualBeneficio = dados.qualBeneficio ?? this.qualBeneficio;
  }

  adicionarObservacao(obs: NovaObservacao): Observacao {
    if (this.estaClassificada()) {
      throw new IdeiaJaClassificadaError(this.id);
    }
    const observacao = Observacao.criar(this.id, obs);
    this.observacoes.push(observacao);
    return observacao;
  }

  classificar(dados: NovaClassificacao): Classificacao {
    if (this.estaClassificada()) {
      throw new IdeiaJaClassificadaError(this.id);
    }
    this.classificacao = Classificacao.criar(this.id, dados);
    return this.classificacao;
  }

  getStatus(): StatusIdeia {
    if (!this.classificacao) return "EM_AVALIACAO";
    return this.classificacao.resultado;
  }
}
```

**Por que isso é o ponto certo de equilíbrio**: a regra de imutabilidade é testável isoladamente (sem HTTP, sem banco), e qualquer use case que tentar violar a regra falha de forma consistente — não depende de o desenvolvedor "lembrar" de checar em todo endpoint.

**Camada extra de segurança (defesa em profundidade)**: constraint `UNIQUE` em `classificacoes.ideia_id` no banco, para blindar contra condição de corrida (duas requisições simultâneas de classificação).

### 3.4 Nota importante sobre as datas (`dataRegistro`, `dataObservacao`, `dataClassificacao`)

O enunciado descreve um processo de **transcrição manual** de uma ficha física para o sistema (a planilha reflete exatamente o que está na ficha, incluindo erros que podem ser corrigidos). Isso significa que essas datas **não devem ser geradas automaticamente pelo servidor (`now()`)** — elas são informações de negócio, preenchidas por quem está fazendo o lançamento, podendo divergir da data real do registro no sistema. Portanto:

- `dataRegistro`, `dataObservacao`, `dataClassificacao` → **campos de entrada obrigatórios** no payload da requisição.
- `createdAt` / `updatedAt` → colunas técnicas de auditoria, geradas pelo banco (`CURRENT_TIMESTAMP`), **não confundir com as datas de negócio acima**.

### 3.5 Erros de Domínio

```ts
export class DomainError extends Error {}

export class IdeiaNaoEncontradaError extends DomainError {
  constructor(id: number) { super(`Ideia ${id} não encontrada.`); }
}

export class IdeiaJaClassificadaError extends DomainError {
  constructor(id: number) {
    super(`Ideia ${id} já foi classificada e não pode mais ser alterada.`);
  }
}
```

---

## 4. Modelo de Dados (DDL — MariaDB)

```sql
CREATE TABLE ideias (
  id                        INT AUTO_INCREMENT PRIMARY KEY,
  re_autor                  VARCHAR(20)  NOT NULL,
  o_que_pode_ser_melhorado  TEXT         NOT NULL,
  como_e_feito_hoje         TEXT         NOT NULL,
  como_pode_ser_melhorado   TEXT         NOT NULL,
  qual_beneficio            TEXT         NOT NULL,
  data_registro             DATE         NOT NULL,
  created_at                DATETIME     DEFAULT CURRENT_TIMESTAMP,
  updated_at                DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE observacoes (
  id                           INT AUTO_INCREMENT PRIMARY KEY,
  ideia_id                     INT NOT NULL,
  data_observacao              DATE NOT NULL,
  observacao                   TEXT NOT NULL,
  re_responsavel_avaliacao     VARCHAR(20) NOT NULL,
  created_at                   DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_observacoes_ideia FOREIGN KEY (ideia_id) REFERENCES ideias(id)
);

CREATE TABLE classificacoes (
  id                              INT AUTO_INCREMENT PRIMARY KEY,
  ideia_id                        INT NOT NULL UNIQUE,
  data_classificacao              DATE NOT NULL,
  resultado                       ENUM('CANCELADA','IMPLANTADA') NOT NULL,
  parecer                         TEXT NOT NULL,
  re_responsavel_classificacao    VARCHAR(20) NOT NULL,
  created_at                      DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_classificacoes_ideia FOREIGN KEY (ideia_id) REFERENCES ideias(id)
);

CREATE INDEX idx_observacoes_ideia_id ON observacoes(ideia_id);
```

Equivalente em `schema.prisma` deve ser gerado a partir disso (usar `@@map` para manter nomes de tabela/coluna em snake_case enquanto o código TS usa camelCase).

---

## 5. Estrutura de Pastas

```
backend/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── domain/
│   │   ├── entities/
│   │   │   ├── ideia.entity.ts
│   │   │   ├── observacao.entity.ts
│   │   │   └── classificacao.entity.ts
│   │   ├── errors/
│   │   │   └── domain-errors.ts
│   │   └── repositories/
│   │       └── ideia.repository.ts          # interface (contrato) + InjectionToken
│   │
│   ├── application/
│   │   ├── use-cases/
│   │   │   ├── criar-ideia.use-case.ts
│   │   │   ├── atualizar-ideia.use-case.ts
│   │   │   ├── listar-ideias.use-case.ts
│   │   │   ├── obter-detalhes-ideia.use-case.ts
│   │   │   ├── registrar-observacao.use-case.ts
│   │   │   ├── listar-observacoes.use-case.ts
│   │   │   ├── classificar-ideia.use-case.ts
│   │   │   └── obter-classificacao.use-case.ts
│   │   └── dtos/
│   │       └── ideia.dto.ts                  # tipos de saída (não confundir com DTOs HTTP)
│   │
│   ├── infrastructure/
│   │   ├── prisma/
│   │   │   ├── prisma.module.ts
│   │   │   ├── prisma.service.ts             # extends PrismaClient, hooks de lifecycle
│   │   │   └── prisma-ideia.repository.ts    # implementa IdeiaRepository
│   │   └── http/
│   │       └── ideias/
│   │           ├── ideias.module.ts
│   │           ├── ideias.controller.ts
│   │           ├── observacoes.controller.ts
│   │           ├── classificacao.controller.ts
│   │           └── dto/                       # DTOs de entrada HTTP (class-validator)
│   │               ├── criar-ideia.dto.ts
│   │               ├── atualizar-ideia.dto.ts
│   │               ├── criar-observacao.dto.ts
│   │               ├── criar-classificacao.dto.ts
│   │               └── listar-ideias-query.dto.ts
│   │
│   ├── shared/
│   │   ├── config/
│   │   │   ├── config.module.ts
│   │   │   └── env.validation.ts             # validação de env vars (class-validator, fail-fast)
│   │   ├── filters/
│   │   │   └── domain-exception.filter.ts    # @Catch(DomainError)
│   │   └── logger/
│   │       └── logger.module.ts              # nestjs-pino
│   │
│   ├── app.module.ts                          # módulo raiz (importa ConfigModule, PrismaModule, IdeiasModule)
│   └── main.ts                                # bootstrap (NestFactory.create + ValidationPipe global)
│
├── test/
│   ├── unit/
│   │   └── domain/ideia.entity.spec.ts        # puro, sem Nest
│   └── integration/
│       └── ideias.e2e-spec.ts                 # Test.createTestingModule + supertest
│
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── package.json
├── tsconfig.json
├── nest-cli.json
└── README.md
```

**Responsabilidade de cada camada (resumo mental para quem for codificar):**

- `domain/`: regras de negócio puras, zero dependência de framework/banco/HTTP — **sem imports do `@nestjs/*`**.
- `application/`: orquestra via **use cases como `@Injectable()`**: busca agregado via repositório (injetado pelo token `IDEIA_REPOSITORY`) → chama método de domínio → persiste → retorna DTO de saída. Nenhuma regra de negócio nova deve nascer aqui, só orquestração.
- `infrastructure/`: tudo que é "detalhe técnico" — módulos Nest, Prisma, controllers, DTOs HTTP com `class-validator`.
- `shared/`: coisas transversais (config validado, exception filter global, logger).

**Como fica a injeção de dependência (DI) do repositório**, exemplo em `ideias.module.ts`:

```ts
export const IDEIA_REPOSITORY = Symbol("IDEIA_REPOSITORY");

@Module({
  imports: [PrismaModule],
  controllers: [IdeiasController, ObservacoesController, ClassificacaoController],
  providers: [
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
```

Cada use case injeta o repositório via `@Inject(IDEIA_REPOSITORY) private readonly ideiaRepository: IdeiaRepository`. Nos testes, basta sobrescrever esse provider por um fake em memória (`overrideProvider(IDEIA_REPOSITORY).useValue(fakeRepo)`), sem precisar de nenhum container de DI paralelo.

---

## 6. Contratos da API REST

Base path: `/api`

### 6.1 Ideias

#### `POST /api/ideias` — Nova ideia
**Request body:**
```json
{
  "reAutor": "12345",
  "oQuePodeSerMelhorado": "Tempo de resposta do suporte interno",
  "comoEFeitoHoje": "Chamados são abertos por e-mail sem SLA definido",
  "comoPodeSerMelhorado": "Implantar ferramenta de ticket com SLA",
  "qualBeneficio": "Redução do tempo médio de atendimento",
  "dataRegistro": "2026-06-10"
}
```
- **201 Created** → retorna a ideia criada (ver shape em 6.1.1)
- **400 Bad Request** → payload inválido (campo faltando/tipo errado)

#### `GET /api/ideias` — Listagem
Query params opcionais: `status` (`EM_AVALIACAO|CANCELADA|IMPLANTADA`), `page`, `limit` (defaults: page=1, limit=20 — paginação é opcional para o MVP, mas já deixar o use case pronto pra receber é barato).

- **200 OK**
```json
{
  "data": [
    {
      "id": 1,
      "codigo": "Ideia 1",
      "reAutor": "12345",
      "oQuePodeSerMelhorado": "Tempo de resposta do suporte interno",
      "status": "EM_AVALIACAO",
      "dataRegistro": "2026-06-10"
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 1
}
```

#### `GET /api/ideias/:id` — Detalhes
- **200 OK**
```json
{
  "id": 1,
  "codigo": "Ideia 1",
  "reAutor": "12345",
  "oQuePodeSerMelhorado": "...",
  "comoEFeitoHoje": "...",
  "comoPodeSerMelhorado": "...",
  "qualBeneficio": "...",
  "dataRegistro": "2026-06-10",
  "status": "IMPLANTADA",
  "observacoes": [
    { "id": 1, "dataObservacao": "2026-06-12", "observacao": "Viável tecnicamente", "reResponsavelAvaliacao": "999" }
  ],
  "classificacao": {
    "dataClassificacao": "2026-06-20",
    "resultado": "IMPLANTADA",
    "parecer": "Aplicado no setor X com sucesso",
    "reResponsavelClassificacao": "999"
  }
}
```
- **404 Not Found** → ideia não existe

#### `PUT /api/ideias/:id` — Atualiza dados (somente antes da classificação)
**Request body (todos os campos opcionais, mas ao menos 1 obrigatório):**
```json
{
  "oQuePodeSerMelhorado": "texto corrigido",
  "comoEFeitoHoje": "texto corrigido",
  "comoPodeSerMelhorado": "texto corrigido",
  "qualBeneficio": "texto corrigido"
}
```
- **200 OK** → retorna ideia atualizada
- **404 Not Found**
- **409 Conflict** → `{ "error": "IDEIA_JA_CLASSIFICADA", "message": "Ideia 1 já foi classificada e não pode mais ser alterada." }`
- **400 Bad Request** → payload vazio/inválido

### 6.2 Observações

#### `POST /api/ideias/:id/observacoes`
```json
{
  "dataObservacao": "2026-06-12",
  "observacao": "Ideia viável, aguardando validação de custo",
  "reResponsavelAvaliacao": "999"
}
```
- **201 Created**
- **404 Not Found** (ideia não existe)
- **409 Conflict** (ideia já classificada)

#### `GET /api/ideias/:id/observacoes`
- **200 OK** → array de observações
- **404 Not Found**

### 6.3 Classificação

#### `POST /api/ideias/:id/classificacao`
```json
{
  "dataClassificacao": "2026-06-20",
  "resultado": "IMPLANTADA",
  "parecer": "Aplicado no setor X com sucesso",
  "reResponsavelClassificacao": "999"
}
```
- **201 Created**
- **404 Not Found** (ideia não existe)
- **409 Conflict** (ideia já classificada anteriormente)
- **400 Bad Request** (`resultado` fora do enum, campos faltando)

#### `GET /api/ideias/:id/classificacao`
- **200 OK** → dados da classificação
- **404 Not Found** → ideia não existe **ou** ideia ainda não classificada (usar mensagem que diferencie os dois casos)

### 6.4 Utilidade

#### `GET /health`
- **200 OK** → `{ "status": "ok" }` (útil para healthcheck do container)

---

## 7. Tratamento de Erros (Exception Filter global do Nest)

Mapear classes de erro de domínio para HTTP status em um único lugar, via `@Catch(DomainError)` — evita `try/catch` duplicado em cada controller. Os use cases apenas lançam os erros de domínio (`throw new IdeiaJaClassificadaError(id)`); o Nest intercepta na saída:

```ts
// shared/filters/domain-exception.filter.ts
@Catch(DomainError)
export class DomainExceptionFilter implements ExceptionFilter {
  catch(exception: DomainError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = this.resolveStatus(exception);
    response.status(status).json({
      error: exception.constructor.name.replace(/Error$/, "").toUpperCase(),
      message: exception.message,
    });
  }

  private resolveStatus(exception: DomainError): number {
    if (exception instanceof IdeiaNaoEncontradaError) return HttpStatus.NOT_FOUND;
    if (exception instanceof IdeiaJaClassificadaError) return HttpStatus.CONFLICT;
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }
}
```

Registrado globalmente em `main.ts` via `app.useGlobalFilters(new DomainExceptionFilter())`.

| Erro | HTTP Status | Body |
|---|---|---|
| `IdeiaNaoEncontradaError` | 404 | `{ error: "IDEIA_NAO_ENCONTRADA", message }` |
| `IdeiaJaClassificadaError` | 409 | `{ error: "IDEIA_JA_CLASSIFICADA", message }` |
| Falha de validação (`class-validator`, via `ValidationPipe`) | 400 | Formato padrão do Nest: `{ statusCode: 400, message: [...], error: "Bad Request" }` (o próprio `ValidationPipe` global já cuida disso, não precisa de filtro customizado) |
| Não mapeado | 500 | Formato padrão do Nest (`InternalServerErrorException`), logado via `nestjs-pino` |

`main.ts` também configura o `ValidationPipe` global com `whitelist: true` e `forbidNonWhitelisted: true`, garantindo que payloads com campos não previstos no DTO sejam rejeitados (boa prática de segurança e clareza de contrato).

---

## 8. Estratégia de Testes

Objetivo: cobrir o que **importa** (regra de negócio crítica + contrato HTTP principal), sem perseguir 100% de cobertura — o que seria desproporcional para um MVP de teste técnico.

1. **Testes unitários de domínio** (`test/unit/domain/ideia.entity.spec.ts`) — **sem Nest, sem banco, sem HTTP** (só `new Ideia(...)` e chamadas diretas aos métodos):
   - Cria ideia → `getStatus()` deve ser `EM_AVALIACAO`.
   - Classifica ideia → `getStatus()` reflete resultado.
   - Após classificar: `atualizarDados()` deve lançar `IdeiaJaClassificadaError`.
   - Após classificar: `adicionarObservacao()` deve lançar `IdeiaJaClassificadaError`.
   - Após classificar: `classificar()` novamente deve lançar `IdeiaJaClassificadaError`.

2. **Testes de use case** usando `Test.createTestingModule({ providers: [CriarIdeiaUseCase, { provide: IDEIA_REPOSITORY, useValue: fakeRepository }] })` — repositório fake em memória (implementa `IdeiaRepository` sem Prisma), valida orquestração sem precisar de banco real, rápido para rodar em CI.

3. **Teste e2e/HTTP** (`test/integration/ideias.e2e-spec.ts`) usando `Test.createTestingModule({ imports: [AppModule] }).overrideProvider(IDEIA_REPOSITORY).useValue(fakeRepository)` + `supertest` contra a instância Nest compilada (`app.getHttpAdapter().getInstance()`), cobrindo o fluxo feliz completo: criar → observar → classificar → tentar atualizar depois (espera 409).

> Rodar testes: `npm test` (unitários) e `npm run test:e2e` (scripts padrão gerados pelo Nest CLI). Não é necessário subir Docker/MariaDB para rodar a suíte principal — só os testes de use case/e2e com repositório fake e os unitários de domínio, que já dão cobertura da regra crítica do teste.

---

## 9. Docker / Docker Compose

```yaml
# docker-compose.yml
services:
  db:
    image: mariadb:11
    restart: unless-stopped
    environment:
      MARIADB_ROOT_PASSWORD: root
      MARIADB_DATABASE: dideias
      MARIADB_USER: dideias
      MARIADB_PASSWORD: dideias
    ports:
      - "3306:3306"
    volumes:
      - db_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mariadb-admin", "ping", "-h", "localhost", "-u", "root", "-proot"]
      interval: 5s
      timeout: 5s
      retries: 10

  backend:
    build: .
    restart: unless-stopped
    environment:
      DATABASE_URL: "mysql://dideias:dideias@db:3306/dideias"
      PORT: 3000
    ports:
      - "3000:3000"
    depends_on:
      db:
        condition: service_healthy
    command: sh -c "npx prisma migrate deploy && node dist/main.js"
    # dist/main.js é o resultado do `nest build` (usa tsc/webpack conforme nest-cli.json)

volumes:
  db_data:
```

`Dockerfile` (multi-stage simples: build TS → runtime enxuto com `node:20-alpine`).

`.env.example`:
```
DATABASE_URL="mysql://dideias:dideias@localhost:3306/dideias"
PORT=3000
LOG_LEVEL=info
```

---

## 10. Ordem de Implementação (passo a passo)

1. **Setup do projeto**: `nest new backend` (Nest CLI) como base, ajustar ESLint/Prettier, remover boilerplate de exemplo (`app.controller.ts` padrão etc.), instalar `prisma`, `@prisma/client`, `class-validator`, `class-transformer`, `nestjs-pino`.
2. **Config e infraestrutura mínima**: `shared/config/config.module.ts` + `env.validation.ts` (validação de env vars fail-fast, pode usar `@nestjs/config` com `validate` custom via `class-validator`), `shared/logger/logger.module.ts`.
3. **Prisma**: escrever `schema.prisma` a partir do DDL da seção 4, rodar `prisma migrate dev --name init`; criar `PrismaModule`/`PrismaService`.
4. **Domínio**: implementar `Ideia`, `Observacao`, `Classificacao`, erros de domínio (tudo sem Nest), e os testes unitários (seção 8.1) — **rodar e ver passar antes de seguir**.
5. **Interface de repositório** (`domain/repositories/ideia.repository.ts` + token `IDEIA_REPOSITORY`) + implementação fake em memória (usada nos testes) + implementação Prisma real (`PrismaIdeiaRepository`).
6. **Use cases** (`application/use-cases/*`) como `@Injectable()`, um por funcionalidade solicitada no PDF, com testes via `Test.createTestingModule` + repositório fake.
7. **Camada HTTP**: DTOs com `class-validator` → `IdeiasModule` (controllers + providers, wiring do token `IDEIA_REPOSITORY`) → `DomainExceptionFilter` → `main.ts` (bootstrap + `ValidationPipe` global).
8. **Teste e2e** cobrindo o fluxo feliz + o caso de conflito (409).
9. **Dockerfile + docker-compose**, validar `docker compose up` de ponta a ponta com banco limpo (`nest build` gerando `dist/main.js`).
10. **README** com instruções de execução (seção 11).
11. *(Opcional, se sobrar tempo)*: `@nestjs/swagger` (gera OpenAPI automaticamente a partir dos DTOs decorados — ganho alto para esforço baixo no Nest), paginação real na listagem, seed script com dados de exemplo.

---

## 11. README (estrutura esperada no entregável)

- Pré-requisitos (Docker, Docker Compose).
- Como rodar: `docker compose up --build` (migrations rodam automaticamente via `prisma migrate deploy` no comando do serviço `backend`).
- Como rodar localmente sem Docker (para debug): instalar deps, configurar `.env`, `npx prisma migrate dev`, `npm run start:dev` (script padrão do Nest CLI, com watch mode).
- Como rodar os testes: `npm test`.
- Lista de endpoints (tabela resumida, remetendo à seção 6 deste plano).
- Decisões de design (breve, 4-5 bullets) — mesma lógica da seção 1/2 deste plano, resumida para quem for avaliar o teste.

---

## 12. Checklist de aderência ao enunciado

- [x] Todas as 8 funcionalidades solicitadas mapeadas 1:1 em endpoints.
- [x] Regra "imutável após classificação" garantida no domínio + reforçada por constraint `UNIQUE` no banco.
- [x] Identificador sequencial da ideia (`id` auto-increment + campo `codigo: "Ideia N"` na resposta).
- [x] Datas de negócio (`dataRegistro`, `dataObservacao`, `dataClassificacao`) tratadas como entrada, não geradas pelo servidor.
- [x] Sem autenticação/autorização, conforme escopo do MVP.
- [x] Node.js + API REST + banco relacional (MariaDB) + preparado para rodar via Docker/Docker Compose.
- [x] Separação clara de camadas sem verbosidade de hexagonal "de manual".
