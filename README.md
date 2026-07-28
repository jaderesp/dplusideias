# D+Ideias Backend

API REST do MVP para sistematizar o processo de cadastro, avaliacao e classificacao de ideias descrito no teste tecnico.

## Pre-requisitos

- Docker
- Docker Compose

## Como rodar com Docker

```bash
docker compose up --build
```

A API sobe em `http://localhost:3000`, com migrations aplicadas automaticamente.

Documentação Swagger disponível em `http://localhost:3000/docs`.

## Como rodar localmente sem Docker

```bash
pnpm install
cp .env.example .env
docker compose up -d db
pnpm prisma:generate
pnpm prisma:migrate:deploy
pnpm start:dev
```

## Testes

```bash
pnpm test
pnpm test:e2e
```

## Qualidade e hooks

O projeto está configurado com:

- `Husky` para hooks locais
- `lint-staged` no `pre-commit`
- `commitlint` no `commit-msg`
- `lint + test + build` no `pre-push`

Comandos úteis:

```bash
pnpm lint
pnpm lint:fix
pnpm test
pnpm build
pnpm check
```

## Endpoints

| Metodo | Endpoint | Descricao |
| --- | --- | --- |
| `POST` | `/api/ideias` | Nova ideia |
| `GET` | `/api/ideias` | Listagem de ideias |
| `GET` | `/api/ideias/:id` | Detalhes de uma ideia |
| `PUT` | `/api/ideias/:id` | Atualiza uma ideia nao classificada |
| `POST` | `/api/ideias/:id/observacoes` | Registra observacao |
| `GET` | `/api/ideias/:id/observacoes` | Lista observacoes |
| `POST` | `/api/ideias/:id/classificacao` | Registra classificacao |
| `GET` | `/api/ideias/:id/classificacao` | Consulta classificacao |
| `GET` | `/health` | Health check |
| `GET` | `/docs` | Documentacao Swagger |

## Decisoes de design

- separacao em camadas pragmatica: `domain`, `application`, `infrastructure` e `shared`;
- regra critica de imutabilidade apos classificacao concentrada na entidade `Ideia`;
- `status` derivado da classificacao, sem coluna redundante no banco;
- repositório abstrato no dominio e implementacao concreta com Prisma na infraestrutura;
- datas de negocio recebidas no payload, respeitando o processo manual descrito no enunciado.

## Estrutura

```text
src/
  domain/
    entities/
    errors/
    repositories/
  application/
    dtos/
    use-cases/
  infrastructure/
    prisma/
    http/
      ideias/
  shared/
    config/
    filters/
    logger/
```
