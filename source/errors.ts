/**
 * Stable public error catalogue for @raiton/responses.
 *
 * Codes are stable across releases and safe to expose in CLI JSON output.
 */
export interface ResponseErrorDefinition {
  code: string
  status: number
  message: string
  docsUrl: string
}

const DOCS = "https://github.com/protorians/raiton-responses/blob/main/docs/errors.md"

function define(key: string, status: number, message: string): ResponseErrorDefinition {
  const code = `RESPONSES_${key}`
  return {code, status, message, docsUrl: `${DOCS}#${code.toLowerCase()}`}
}

export const RESPONSES_ERRORS = {
  CODE_INVALID: define("CODE_INVALID", 500, "Le code de réponse est invalide."),
  DOMAIN_INVALID: define("DOMAIN_INVALID", 500, "Le domaine de réponse est invalide."),
  LOCAL_CODE_INVALID: define("LOCAL_CODE_INVALID", 500, "L'identifiant local de réponse est invalide."),
  TYPE_INVALID: define("TYPE_INVALID", 500, "Le type de réponse est invalide."),
  SEVERITY_INVALID: define("SEVERITY_INVALID", 500, "La gravité de réponse est invalide."),
  ENTRY_INVALID: define("ENTRY_INVALID", 500, "La définition de réponse est invalide."),
  METADATA_INVALID: define("METADATA_INVALID", 500, "Les métadonnées de réponse sont invalides."),
  CODE_COLLISION: define("CODE_COLLISION", 500, "Le code de réponse est déjà utilisé."),
  DOMAIN_COLLISION: define("DOMAIN_COLLISION", 500, "Le domaine de réponse est déjà attribué à un autre dictionnaire."),
  DICTIONARY_NAME_COLLISION: define("DICTIONARY_NAME_COLLISION", 500, "Le nom de dictionnaire est déjà utilisé."),
  DICTIONARY_INVALID: define("DICTIONARY_INVALID", 500, "Le dictionnaire de réponses est invalide."),
  FILE_EXISTS: define("FILE_EXISTS", 409, "Le fichier cible existe déjà."),
  USAGE_INVALID: define("USAGE_INVALID", 400, "L'utilisation de la commande est invalide."),
  INTERNAL_ERROR: define("INTERNAL_ERROR", 500, "Une erreur interne est survenue."),
} as const

export type ResponsesErrorCode = (typeof RESPONSES_ERRORS)[keyof typeof RESPONSES_ERRORS]["code"]

export class ResponseError extends Error {
  public readonly code: ResponsesErrorCode
  public readonly status: number
  public readonly details?: Record<string, unknown>
  public readonly docsUrl: string

  constructor(
    definition: ResponseErrorDefinition,
    details?: Record<string, unknown>,
    message?: string,
  ) {
    super(message ?? definition.message)
    this.name = "ResponseError"
    this.code = definition.code as ResponsesErrorCode
    this.status = definition.status
    this.details = details
    this.docsUrl = definition.docsUrl
  }

  toJSON(): Record<string, unknown> {
    return {
      error: true,
      code: this.code,
      status: this.status,
      message: this.message,
      ...(this.details ? {details: this.details} : {}),
      docsUrl: this.docsUrl,
    }
  }
}

export function isResponseError(error: unknown): error is ResponseError {
  return error instanceof ResponseError
    || Boolean(
      error
      && typeof error === "object"
      && (error as any).name === "ResponseError"
      && typeof (error as any).code === "string"
      && (error as any).code.startsWith("RESPONSES_"),
    )
}

export function responseErrorFor(code: string): ResponseErrorDefinition | undefined {
  return Object.values(RESPONSES_ERRORS).find(error => error.code === code)
}
