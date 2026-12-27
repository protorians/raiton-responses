import type {ParseableType} from "raiton/types"
import type {ResponseSeverity, ResponseType} from "./codec.ts"

export type ResponseMetadata = Record<string, ParseableType>

export interface ResponseEntryInput {
  status: number
  message: string
  severity?: ResponseSeverity
  id?: number
  metadata?: ResponseMetadata
}

export interface ResponseEntryDefinition extends ResponseEntryInput {
  readonly type: ResponseType
}

export interface DefinedResponseEntry {
  readonly key: string
  readonly dictionary: string
  readonly domain: number
  readonly localCode: number
  readonly value: number
  readonly code: string
  readonly type: ResponseType
  readonly severity: string
  readonly severityValue: number
  readonly status: number
  readonly message: string
  readonly metadata: Readonly<ResponseMetadata>
}

export interface ResponseCallOptions {
  message?: string
  metadata?: ResponseMetadata
}

export interface ResponseEnvelope<T = any> {
  statusCode: number
  message: string
  data: T
  code: string
  type: ResponseType
  severity: string
  severityValue: number
  error: boolean
  [key: string]: unknown
}

export interface ResponseCaller {
  (data?: any, options?: ResponseCallOptions): ResponseEnvelope
  readonly entry: DefinedResponseEntry
  throw(data?: any, options?: ResponseCallOptions): never
}

export interface ResponseDictionary<
  Entries extends Record<string, ResponseEntryDefinition> = Record<string, ResponseEntryDefinition>,
> {
  readonly kind: "response-dictionary"
  readonly name: string
  readonly domain: number
  readonly size: number
  readonly entries: Readonly<Record<keyof Entries, DefinedResponseEntry>>
  has(key: string): key is Extract<keyof Entries, string>
  get<K extends keyof Entries>(key: K): DefinedResponseEntry
  respond<K extends keyof Entries>(key: K, data?: any, options?: ResponseCallOptions): ResponseEnvelope
  throw<K extends keyof Entries>(key: K, data?: any, options?: ResponseCallOptions): never
  catalog(): DefinedResponseEntry[]
}

export type ResponsesFor<Entries extends Record<string, ResponseEntryDefinition>> =
  ResponseDictionary<Entries> & {[K in keyof Entries]: ResponseCaller}

export interface ResponseDictionaryOptions<Entries extends Record<string, ResponseEntryDefinition>> {
  name: string
  domain: number
  entries: Entries
}
