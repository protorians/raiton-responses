import {parseResponseCode} from "./codec.ts"
import {isResponseDictionary} from "./dictionary.ts"
import {RESPONSES_ERRORS, ResponseError, isResponseError} from "./errors.ts"
import type {DefinedResponseEntry, ResponseDictionary} from "./types.ts"

export interface ResponseCatalogSnapshot {
  version: 1
  entries: DefinedResponseEntry[]
}

function codeValue(code: string | number): number | undefined {
  try {
    return parseResponseCode(code).value
  } catch (error) {
    if (isResponseError(error)) return undefined
    return undefined
  }
}

export class ResponseCatalog {
  private readonly byName = new Map<string, ResponseDictionary>()
  private readonly byDomain = new Map<number, ResponseDictionary>()
  private readonly byCode = new Map<number, DefinedResponseEntry>()
  private readonly byKey = new Map<string, Map<string, DefinedResponseEntry>>()

  register<Entries extends Record<string, any>>(dictionary: ResponseDictionary<Entries>): this {
    if (!isResponseDictionary(dictionary)) {
      throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {dictionary})
    }
    const existing = this.byName.get(dictionary.name)
    if (existing === dictionary) return this
    if (existing) {
      throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_NAME_COLLISION, {
        name: dictionary.name,
        existing: existing.name,
      })
    }
    const existingDomain = this.byDomain.get(dictionary.domain)
    if (existingDomain) {
      throw new ResponseError(RESPONSES_ERRORS.DOMAIN_COLLISION, {
        domain: dictionary.domain,
        existing: existingDomain.name,
        dictionary: dictionary.name,
      })
    }

    const entries = dictionary.catalog()
    const seenCodes = new Set<number>()
    for (const entry of entries) {
      if (this.byCode.has(entry.value) || seenCodes.has(entry.value)) {
        throw new ResponseError(RESPONSES_ERRORS.CODE_COLLISION, {
          code: entry.code,
          dictionary: dictionary.name,
          key: entry.key,
        })
      }
      const parsed = parseResponseCode(entry.code)
      if (parsed.value !== entry.value) {
        throw new ResponseError(RESPONSES_ERRORS.CODE_INVALID, {
          code: entry.code,
          dictionary: dictionary.name,
          key: entry.key,
        })
      }
      seenCodes.add(entry.value)
    }

    this.byName.set(dictionary.name, dictionary)
    this.byDomain.set(dictionary.domain, dictionary)
    const entryMap = new Map<string, DefinedResponseEntry>()
    for (const entry of entries) {
      this.byCode.set(entry.value, entry)
      entryMap.set(entry.key, entry)
    }
    this.byKey.set(dictionary.name, entryMap)
    return this
  }

  has(dictionaryName: string): boolean {
    return this.byName.has(dictionaryName)
  }

  get(code: string | number): DefinedResponseEntry | undefined {
    const value = codeValue(code)
    return value === undefined ? undefined : this.byCode.get(value)
  }

  find(dictionaryName: string, key: string): DefinedResponseEntry | undefined {
    return this.byKey.get(dictionaryName)?.get(key)
  }

  list(): DefinedResponseEntry[] {
    const entries: DefinedResponseEntry[] = []
    for (const dictionary of this.byName.values()) {
      entries.push(...dictionary.catalog())
    }
    return entries
  }

  dictionaries(): ResponseDictionary[] {
    return [...this.byName.values()]
  }

  catalog(): ResponseCatalogSnapshot {
    return {version: 1, entries: this.list()}
  }

  validate(): void {
    for (const dictionary of this.byName.values()) {
      if (this.byDomain.get(dictionary.domain) !== dictionary) {
        throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {
          dictionary: dictionary.name,
          reason: "domain-index",
        })
      }
      const entryMap = this.byKey.get(dictionary.name)
      for (const entry of dictionary.catalog()) {
        let parsed
        try {
          parsed = parseResponseCode(entry.code)
        } catch (error) {
          if (isResponseError(error)) throw error
          throw new ResponseError(RESPONSES_ERRORS.CODE_INVALID, {code: entry.code})
        }
        if (
          parsed.value !== entry.value
          || parsed.type !== entry.type
          || parsed.severity !== entry.severity
          || parsed.severityValue !== entry.severityValue
          || parsed.domain !== entry.domain
          || parsed.localCode !== entry.localCode
          || this.byCode.get(entry.value) !== entry
          || entryMap?.get(entry.key) !== entry
        ) {
          throw new ResponseError(RESPONSES_ERRORS.CODE_INVALID, {
            code: entry.code,
            dictionary: dictionary.name,
            key: entry.key,
          })
        }
      }
    }
  }

  clear(): void {
    this.byName.clear()
    this.byDomain.clear()
    this.byCode.clear()
    this.byKey.clear()
  }
}

export const globalResponseCatalog = new ResponseCatalog()

export function resetResponseCatalog(): void {
  globalResponseCatalog.clear()
}
