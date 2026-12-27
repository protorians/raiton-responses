import {HttpStatus, RaitonResponses} from "raiton/framework"
import {normalizeSeverity, RESPONSE_TYPES, RESPONSE_TYPE_VALUES} from "./codec.ts"
import type {ResponseSeverity, ResponseType} from "./codec.ts"
import {RESPONSES_ERRORS, ResponseError} from "./errors.ts"
import {ResponseThrowable} from "./throwable.ts"
import type {
  DefinedResponseEntry,
  ResponseCallOptions,
  ResponseCaller,
  ResponseDictionary,
  ResponseDictionaryOptions,
  ResponseEntryDefinition,
  ResponseEntryInput,
  ResponseEnvelope,
  ResponseMetadata,
  ResponsesFor,
} from "./types.ts"

const RESERVED_METADATA_KEYS = new Set([
  "statusCode",
  "message",
  "data",
  "code",
  "type",
  "severity",
  "severityValue",
  "error",
  "errorStack",
])

const RESERVED_ENTRY_KEYS = new Set([
  "kind",
  "name",
  "domain",
  "size",
  "entries",
  "has",
  "get",
  "respond",
  "throw",
  "catalog",
])

function isPlainObject(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function assertMetadata(metadata: unknown, context: Record<string, unknown>): ResponseMetadata {
  if (!isPlainObject(metadata)) {
    throw new ResponseError(RESPONSES_ERRORS.METADATA_INVALID, context)
  }
  for (const key of Object.keys(metadata)) {
    if (RESERVED_METADATA_KEYS.has(key)) {
      throw new ResponseError(RESPONSES_ERRORS.METADATA_INVALID, {...context, key})
    }
  }
  return metadata as ResponseMetadata
}

function isResponseType(value: unknown): value is ResponseType {
  return typeof value === "string" && (RESPONSE_TYPES as readonly string[]).includes(value)
}

export function defineResponse(type: ResponseType, input: ResponseEntryInput): ResponseEntryDefinition {
  if (!isResponseType(type)) {
    throw new ResponseError(RESPONSES_ERRORS.TYPE_INVALID, {type})
  }
  if (!isPlainObject(input)) {
    throw new ResponseError(RESPONSES_ERRORS.ENTRY_INVALID, {type})
  }
  return {...input, type}
}

export function info(input: ResponseEntryInput): ResponseEntryDefinition {
  return defineResponse("info", input)
}

export function success(input: ResponseEntryInput): ResponseEntryDefinition {
  return defineResponse("success", input)
}

export function warning(input: ResponseEntryInput): ResponseEntryDefinition {
  return defineResponse("warning", input)
}

export function error(input: ResponseEntryInput): ResponseEntryDefinition {
  return defineResponse("error", input)
}

function buildResponse(
  entry: DefinedResponseEntry,
  data: any,
  options?: ResponseCallOptions,
): ResponseEnvelope {
  if (options !== undefined && !isPlainObject(options)) {
    throw new ResponseError(RESPONSES_ERRORS.ENTRY_INVALID, {key: entry.key, field: "options"})
  }
  const message = options?.message === undefined ? entry.message : options.message
  if (typeof message !== "string" || !message.trim()) {
    throw new ResponseError(RESPONSES_ERRORS.ENTRY_INVALID, {key: entry.key, field: "message"})
  }
  const callMetadata = options?.metadata === undefined
    ? {}
    : assertMetadata(options.metadata, {key: entry.key, field: "metadata"})
  const metadata = {
    code: entry.code,
    type: entry.type,
    severity: entry.severity,
    severityValue: entry.severityValue,
    error: entry.type === "error",
    ...entry.metadata,
    ...callMetadata,
  }
  return RaitonResponses(
    message,
    data === undefined ? null : data,
    entry.status as HttpStatus,
    metadata as any,
  ) as ResponseEnvelope
}

export function isResponseDictionary(value: unknown): value is ResponseDictionary {
  return Boolean(
    value
    && typeof value === "object"
    && (value as any).kind === "response-dictionary"
    && typeof (value as any).name === "string"
    && typeof (value as any).domain === "number"
    && isPlainObject((value as any).entries)
    && typeof (value as any).catalog === "function",
  )
}

export function defineResponses<Entries extends Record<string, ResponseEntryDefinition>>(
  options: ResponseDictionaryOptions<Entries>,
): ResponsesFor<Entries> {
  if (!isPlainObject(options)) {
    throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {reason: "options"})
  }
  const name = typeof options.name === "string" ? options.name.trim() : ""
  if (!name) {
    throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {field: "name"})
  }
  if (!Number.isInteger(options.domain) || options.domain < 0 || options.domain > 0xFFF) {
    throw new ResponseError(RESPONSES_ERRORS.DOMAIN_INVALID, {domain: options.domain})
  }
  if (!isPlainObject(options.entries)) {
    throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {field: "entries"})
  }

  const keys = Object.keys(options.entries)
  const normalized: Array<{
    key: string
    type: ResponseType
    status: number
    message: string
    severity: string
    severityValue: number
    id?: number
    metadata: ResponseMetadata
  }> = []

  for (const key of keys) {
    if (!key.trim()) {
      throw new ResponseError(RESPONSES_ERRORS.ENTRY_INVALID, {field: "key"})
    }
    if (RESERVED_ENTRY_KEYS.has(key)) {
      throw new ResponseError(RESPONSES_ERRORS.ENTRY_INVALID, {key, reason: "reserved-key"})
    }
    const input = options.entries[key]
    if (!isPlainObject(input)) {
      throw new ResponseError(RESPONSES_ERRORS.ENTRY_INVALID, {key})
    }
    if (!isResponseType(input.type)) {
      throw new ResponseError(RESPONSES_ERRORS.TYPE_INVALID, {key, type: input.type})
    }
    if (!Number.isInteger(input.status) || input.status < 100 || input.status > 599) {
      throw new ResponseError(RESPONSES_ERRORS.ENTRY_INVALID, {key, field: "status"})
    }
    if (typeof input.message !== "string" || !input.message.trim()) {
      throw new ResponseError(RESPONSES_ERRORS.ENTRY_INVALID, {key, field: "message"})
    }
    const normalizedSeverity = normalizeSeverity(input.severity as ResponseSeverity | undefined, input.type)
    let id: number | undefined
    if (input.id !== undefined) {
      if (!Number.isInteger(input.id) || input.id < 0x001 || input.id > 0xFFF) {
        throw new ResponseError(RESPONSES_ERRORS.LOCAL_CODE_INVALID, {key, id: input.id})
      }
      id = input.id
    }
    const metadata = input.metadata === undefined
      ? {}
      : assertMetadata(input.metadata, {key, field: "metadata"})
    normalized.push({
      key,
      type: input.type,
      status: input.status,
      message: input.message,
      severity: normalizedSeverity.severity,
      severityValue: normalizedSeverity.severityValue,
      id,
      metadata: {...metadata},
    })
  }

  const used = new Set<number>()
  for (const entry of normalized) {
    if (entry.id === undefined) continue
    if (used.has(entry.id)) {
      throw new ResponseError(RESPONSES_ERRORS.CODE_COLLISION, {key: entry.key, id: entry.id})
    }
    used.add(entry.id)
  }
  let nextId = 0x001
  for (const entry of normalized) {
    if (entry.id !== undefined) continue
    while (used.has(nextId)) nextId++
    if (nextId > 0xFFF) {
      throw new ResponseError(RESPONSES_ERRORS.LOCAL_CODE_INVALID, {key: entry.key, reason: "exhausted"})
    }
    entry.id = nextId
    used.add(nextId)
  }

  const entries: Record<string, DefinedResponseEntry> = {}
  for (const entry of normalized) {
    const localCode = entry.id!
    const hex = `0x${(
      (RESPONSE_TYPE_VALUES[entry.type] << 28)
      | (entry.severityValue << 24)
      | (options.domain << 12)
      | localCode
    ).toString(16).toUpperCase().padStart(8, "0")}`
    const defined: DefinedResponseEntry = Object.freeze({
      key: entry.key,
      dictionary: name,
      domain: options.domain,
      localCode,
      value: Number.parseInt(hex.slice(2), 16),
      code: hex,
      type: entry.type,
      severity: entry.severity,
      severityValue: entry.severityValue,
      status: entry.status,
      message: entry.message,
      metadata: Object.freeze({...entry.metadata}),
    })
    entries[entry.key] = defined
  }
  Object.freeze(entries)

  const catalog = (): DefinedResponseEntry[] => keys.map(key => entries[key])
  const dictionary: any = {
    kind: "response-dictionary",
    name,
    domain: options.domain,
    size: keys.length,
    entries,
    has: (key: string) => Object.prototype.hasOwnProperty.call(entries, key),
    get: (key: string) => {
      if (!Object.prototype.hasOwnProperty.call(entries, key)) {
        throw new ResponseError(RESPONSES_ERRORS.ENTRY_INVALID, {key, reason: "unknown-key"})
      }
      return entries[key]
    },
    respond: (key: string, data?: any, callOptions?: ResponseCallOptions) => {
      if (!Object.prototype.hasOwnProperty.call(entries, key)) {
        throw new ResponseError(RESPONSES_ERRORS.ENTRY_INVALID, {key, reason: "unknown-key"})
      }
      return buildResponse(entries[key], data, callOptions)
    },
    throw: (key: string, data?: any, callOptions?: ResponseCallOptions) => {
      if (!Object.prototype.hasOwnProperty.call(entries, key)) {
        throw new ResponseError(RESPONSES_ERRORS.ENTRY_INVALID, {key, reason: "unknown-key"})
      }
      throw new ResponseThrowable(buildResponse(entries[key], data, callOptions))
    },
    catalog,
  }
  for (const key of keys) {
    const caller = Object.assign(
      (data?: any, callOptions?: ResponseCallOptions) => buildResponse(entries[key], data, callOptions),
      {
        entry: entries[key],
        throw: (data?: any, callOptions?: ResponseCallOptions): never => {
          throw new ResponseThrowable(buildResponse(entries[key], data, callOptions))
        },
      },
    ) as ResponseCaller
    dictionary[key] = caller
  }
  return Object.freeze(dictionary) as ResponsesFor<Entries>
}
