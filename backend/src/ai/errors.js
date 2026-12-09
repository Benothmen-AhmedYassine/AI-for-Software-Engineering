/** Erreur « métier » lancée quand l'IA ne peut pas fournir de réponse exploitable. */
export class AIUnavailableError extends Error {
  constructor(reason, cause) {
    super(reason);
    this.name = "AIUnavailableError";
    this.cause = cause;
  }
}
