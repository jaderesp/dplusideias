export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class IdeiaNaoEncontradaError extends DomainError {
  constructor(id: number) {
    super(`Ideia ${id} não encontrada.`);
  }
}

export class IdeiaJaClassificadaError extends DomainError {
  constructor(id: number) {
    super(`Ideia ${id} já foi classificada e não pode mais ser alterada.`);
  }
}

export class IdeiaAindaNaoClassificadaError extends DomainError {
  constructor(id: number) {
    super(`Ideia ${id} ainda não possui classificação.`);
  }
}

export class DadosAtualizacaoIdeiaInvalidosError extends DomainError {
  constructor() {
    super('Informe ao menos um campo válido para atualizar a ideia.');
  }
}
