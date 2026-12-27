import fs from "node:fs"
import path from "node:path"
import {pathToFileURL} from "node:url"
import {isResponseDictionary} from "./dictionary.ts"
import {RESPONSES_ERRORS, ResponseError} from "./errors.ts"
import type {ResponseDictionary} from "./types.ts"

export const PACKAGE_NAME = "@raiton/responses"
export const PACKAGE_VERSION = "0.1.0-beta.2"

export interface ResponsesModuleConfigInput {
  dictionaries?: ResponseDictionary[]
}

export interface ResponsesModuleConfig {
  dictionaries: ResponseDictionary[]
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

export function resolveResponsesConfig(input?: ResponsesModuleConfigInput): ResponsesModuleConfig {
  if (input === undefined) return {dictionaries: []}
  if (!isPlainObject(input)) {
    throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {field: "responses"})
  }
  const raw = input.dictionaries
  if (raw === undefined) return {dictionaries: []}
  if (!Array.isArray(raw)) {
    throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {field: "responses.dictionaries"})
  }
  const dictionaries: ResponseDictionary[] = []
  for (const dictionary of raw) {
    if (!isResponseDictionary(dictionary)) {
      throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {field: "responses.dictionaries"})
    }
    dictionaries.push(dictionary)
  }
  return {dictionaries}
}

function collectDictionaries(
  value: unknown,
  out: ResponseDictionary[],
  seen: Set<ResponseDictionary>,
  markFound: () => void,
): void {
  if (isResponseDictionary(value)) {
    markFound()
    if (!seen.has(value)) {
      seen.add(value)
      out.push(value)
    }
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) collectDictionaries(item, out, seen, markFound)
    return
  }
  if (isPlainObject(value)) {
    for (const key of Object.keys(value).sort()) {
      collectDictionaries(value[key], out, seen, markFound)
    }
  }
}

export async function loadResponseDictionaries(
  files: string[],
  workdir = process.cwd(),
): Promise<ResponseDictionary[]> {
  if (!Array.isArray(files) || files.length === 0) {
    throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {
      field: "files",
      hint: "Fournissez au moins un fichier de dictionnaires.",
    })
  }
  const dictionaries: ResponseDictionary[] = []
  const seen = new Set<ResponseDictionary>()
  for (const file of files) {
    const resolved = path.isAbsolute(file) ? file : path.resolve(workdir, file)
    if (!fs.existsSync(resolved)) {
      throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {file, reason: "missing-file"})
    }
    let module: Record<string, any>
    try {
      module = await import(`${pathToFileURL(resolved).href}?t=${Date.now()}`)
    } catch (error: any) {
      throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {
        file,
        reason: "import-failed",
        message: error?.message ?? String(error),
      })
    }
    let found = false
    const markFound = () => { found = true }
    if (Object.prototype.hasOwnProperty.call(module, "default")) {
      collectDictionaries(module.default, dictionaries, seen, markFound)
    }
    for (const key of Object.keys(module).filter(key => key !== "default").sort()) {
      collectDictionaries(module[key], dictionaries, seen, markFound)
    }
    if (!found) {
      throw new ResponseError(RESPONSES_ERRORS.DICTIONARY_INVALID, {
        file,
        reason: "no-dictionaries",
      })
    }
  }
  return dictionaries
}
