import fs from "node:fs"
import path from "node:path"
import {Command, CommanderError} from "commander"
import {ResponseCatalog, type ResponseCatalogSnapshot} from "../catalog.ts"
import {parseResponseCode, type ParsedResponseCode} from "../codec.ts"
import {PACKAGE_VERSION, loadResponseDictionaries} from "../config.ts"
import {RESPONSES_ERRORS, ResponseError, isResponseError} from "../errors.ts"
import type {DefinedResponseEntry} from "../types.ts"
import {canPrompt, promptInit} from "./prompt.ts"

export interface CliRunResult {
  exitCode: number
  stdout: string
  stderr?: string
}

const USAGE_CODES = new Set<string>([
  RESPONSES_ERRORS.DOMAIN_INVALID.code,
  RESPONSES_ERRORS.FILE_EXISTS.code,
  RESPONSES_ERRORS.USAGE_INVALID.code,
])

export function parseDomainOption(value: unknown): number {
  let parsed: number
  if (typeof value === "number") {
    parsed = value
  } else if (typeof value === "string") {
    const trimmed = value.trim()
    if (/^0x[0-9a-fA-F]{1,3}$/.test(trimmed)) {
      parsed = Number.parseInt(trimmed.slice(2), 16)
    } else if (/^[0-9]+$/.test(trimmed)) {
      parsed = Number.parseInt(trimmed, 10)
    } else {
      throw new ResponseError(RESPONSES_ERRORS.USAGE_INVALID, {field: "domain", value})
    }
  } else {
    throw new ResponseError(RESPONSES_ERRORS.USAGE_INVALID, {field: "domain", value})
  }
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 0xFFF) {
    throw new ResponseError(RESPONSES_ERRORS.USAGE_INVALID, {field: "domain", value})
  }
  return parsed
}

function formatDomain(domain: number): string {
  return `0x${domain.toString(16).toUpperCase().padStart(3, "0")}`
}

function exportNameFor(name: string): string {
  const cleaned = name
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map(part => part[0].toUpperCase() + part.slice(1))
    .join("")
  return `${/^[A-Za-z]/.test(cleaned) ? cleaned : "App"}Responses`
}

export function renderInitTemplate(input: {name: string; domain: number}): string {
  const name = input.name.trim()
  const exportName = exportNameFor(name)
  const domain = formatDomain(input.domain)
  return `import {defineResponses, error, info, success, warning} from "@raiton/responses"

export const ${exportName} = defineResponses({
  name: ${JSON.stringify(name)},
  domain: ${domain},
  entries: {
    ok: success({status: 200, message: "OK"}),
    created: success({status: 201, message: "Created"}),
    invalidRequest: error({status: 400, message: "Invalid request"}),
    unauthenticated: error({status: 401, message: "Unauthenticated", severity: "critical"}),
    staleData: warning({status: 200, message: "Stale data"}),
    sessionRefreshed: info({status: 200, message: "Session refreshed"}),
  },
})
`
}

export function renderCatalogTable(entries: DefinedResponseEntry[]): string {
  if (entries.length === 0) return "Aucune réponse déclarée.\n"
  const rows = entries.map(entry => [
    entry.code,
    entry.type.toUpperCase(),
    entry.severity,
    String(entry.status),
    `${entry.dictionary}.${entry.key}`,
    entry.message,
  ])
  const widths = ["CODE", "TYPE", "SEVERITY", "HTTP", "DICTIONARY.KEY", "MESSAGE"].map((header, index) =>
    Math.max(header.length, ...rows.map(row => row[index].length)),
  )
  const formatRow = (row: string[]) => row.map((cell, index) => cell.padEnd(widths[index])).join("  ").trimEnd()
  return [
    formatRow(["CODE", "TYPE", "SEVERITY", "HTTP", "DICTIONARY.KEY", "MESSAGE"]),
    ...rows.map(formatRow),
  ].join("\n") + "\n"
}

export function renderCatalogMarkdown(entries: DefinedResponseEntry[]): string {
  const escape = (value: string) => value.replace(/\|/g, "\\|")
  const lines = [
    "| Code | Type | Severity | HTTP | Dictionary | Key | Message |",
    "|---|---|---|---|---|---|---|",
    ...entries.map(entry =>
      `| \`${entry.code}\` | ${entry.type} | ${entry.severity} | ${entry.status} | ${entry.dictionary} | ${entry.key} | ${escape(entry.message)} |`,
    ),
  ]
  return lines.join("\n") + "\n"
}

export function renderParsedCode(parsed: ParsedResponseCode): string {
  return [
    `Code: ${parsed.hex}`,
    `Type: ${parsed.type}`,
    `Severity: ${parsed.severity} (0x${parsed.severityValue.toString(16).toUpperCase()})`,
    `Domain: ${formatDomain(parsed.domain)}`,
    `Local code: 0x${parsed.localCode.toString(16).toUpperCase().padStart(3, "0")}`,
    `Value: ${parsed.value}`,
  ].join("\n") + "\n"
}

function filesFromOptions(options: Record<string, any>): string[] {
  const raw = options.file ?? options.files
  if (Array.isArray(raw)) {
    const files = raw.flatMap(item => filesFromOptions({files: item}))
    return files.length ? files : ["source/responses.ts"]
  }
  if (typeof raw === "string" && raw.trim()) return [raw.trim()]
  return ["source/responses.ts"]
}

function formatError(payload: Record<string, unknown>, message: string, wantsJson: boolean): string {
  return wantsJson ? JSON.stringify(payload) + "\n" : `${message}\n`
}

export class ResponsesCliService {
  constructor(private readonly workdir = process.cwd()) {}

  private async loadCatalog(options: Record<string, any>): Promise<ResponseCatalog> {
    const files = filesFromOptions(options)
    const dictionaries = await loadResponseDictionaries(files, this.workdir)
    const catalog = new ResponseCatalog()
    for (const dictionary of dictionaries) catalog.register(dictionary)
    return catalog
  }

  private async init(options: Record<string, any>): Promise<Record<string, unknown>> {
    let name = options.name === undefined ? "app" : String(options.name).trim()
    let domainInput = options.domain
    if (domainInput === undefined && canPrompt(options)) {
      const prompted = await promptInit()
      if (!prompted) {
        throw new ResponseError(RESPONSES_ERRORS.USAGE_INVALID, {field: "domain", reason: "cancelled"})
      }
      name = prompted.name.trim()
      domainInput = prompted.domain
    }
    if (!name) {
      throw new ResponseError(RESPONSES_ERRORS.USAGE_INVALID, {field: "name"})
    }
    if (domainInput === undefined) {
      throw new ResponseError(RESPONSES_ERRORS.USAGE_INVALID, {
        field: "domain",
        hint: "Utilisez --domain 0xNNN ou --interactive sur un terminal.",
      })
    }
    const domain = parseDomainOption(domainInput)
    const targetFile = options.file === undefined ? "source/responses.ts" : String(options.file)
    const targetDir = options.dir === undefined ? "." : String(options.dir)
    const target = path.resolve(this.workdir, targetDir, targetFile)
    const relative = path.relative(this.workdir, target).split(path.sep).join("/")
    if (fs.existsSync(target) && !options.force) {
      throw new ResponseError(RESPONSES_ERRORS.FILE_EXISTS, {
        file: relative,
        hint: "Utilisez --force pour remplacer le fichier existant.",
      })
    }
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderInitTemplate({name, domain}), "utf8")
    return {file: relative, name, domain}
  }

  async dispatch(command: string, options: Record<string, any> = {}): Promise<unknown> {
    switch (command) {
      case "init":
        return this.init(options)
      case "list":
        return (await this.loadCatalog(options)).catalog()
      case "validate": {
        const catalog = await this.loadCatalog(options)
        catalog.validate()
        return {
          valid: true,
          dictionaries: catalog.dictionaries().length,
          entries: catalog.list().length,
        }
      }
      case "parse": {
        const code = options.code
        if (code === undefined || code === null || String(code).trim() === "") {
          throw new ResponseError(RESPONSES_ERRORS.USAGE_INVALID, {field: "code"})
        }
        return parseResponseCode(code as string | number)
      }
      case "docs":
        return (await this.loadCatalog(options)).catalog()
      default:
        throw new ResponseError(RESPONSES_ERRORS.USAGE_INVALID, {command})
    }
  }

  async run(argv: string[]): Promise<CliRunResult> {
    const wantsJson = argv.includes("--json")
    let result: unknown
    let lastCommand = ""
    let capturedOut = ""
    let capturedErr = ""
    const program = new Command()
    program
      .name("raiton-responses")
      .description("Dictionnaire de réponses codifiées (@raiton/responses)")
      .version(PACKAGE_VERSION)
      .exitOverride()
      .configureOutput({
        writeOut: (value: string) => { capturedOut += value },
        writeErr: (value: string) => { capturedErr += value },
      })
    const {createResponsesCliProgram} = await import("../commands/definitions.ts")
    createResponsesCliProgram(program, {
      execute: async (command, options) => {
        lastCommand = command
        result = await this.dispatch(command, options)
        return result
      },
    })
    try {
      await program.parseAsync(argv, {from: "user"})
    } catch (error) {
      if (error instanceof CommanderError) {
        if (["commander.helpDisplayed", "commander.version", "commander.help"].includes(error.code)) {
          return {exitCode: 0, stdout: capturedOut || capturedErr}
        }
        const payload = {
          error: true,
          code: RESPONSES_ERRORS.USAGE_INVALID.code,
          message: error.message,
        }
        return {
          exitCode: error.code.startsWith("commander.") ? 2 : 1,
          stdout: "",
          stderr: formatError(payload, error.message, wantsJson),
        }
      }
      if (isResponseError(error)) {
        return {
          exitCode: USAGE_CODES.has(error.code) ? 2 : 1,
          stdout: "",
          stderr: formatError(error.toJSON(), error.message, wantsJson),
        }
      }
      const message = (error as any)?.message ?? String(error)
      const payload = {error: true, code: RESPONSES_ERRORS.INTERNAL_ERROR.code, message}
      return {
        exitCode: 1,
        stdout: "",
        stderr: formatError(payload, message, wantsJson),
      }
    }
    if (result === undefined) {
      if (!lastCommand) return {exitCode: 0, stdout: capturedOut || program.helpInformation()}
      return {exitCode: 0, stdout: capturedOut}
    }
    let stdout: string
    if (wantsJson) {
      stdout = JSON.stringify(result) + "\n"
    } else if (lastCommand === "list") {
      stdout = renderCatalogTable((result as ResponseCatalogSnapshot).entries)
    } else if (lastCommand === "docs") {
      stdout = renderCatalogMarkdown((result as ResponseCatalogSnapshot).entries)
    } else if (lastCommand === "parse") {
      stdout = renderParsedCode(result as ParsedResponseCode)
    } else {
      stdout = JSON.stringify(result, null, 2) + "\n"
    }
    return {exitCode: 0, stdout}
  }
}
