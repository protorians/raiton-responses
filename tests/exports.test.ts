import {describe, expect, it} from "bun:test"
import fs from "node:fs"
import path from "node:path"
import * as pkg from "../source/index.ts"
import * as artifacts from "../source/artifacts.ts"

const root = path.join(import.meta.dir, "..")

describe("public surface", () => {
  it("exports the complete runtime API", () => {
    for (const name of [
      "PACKAGE_NAME", "PACKAGE_VERSION", "RESPONSES_ERRORS", "ResponseError", "isResponseError", "responseErrorFor",
      "RESPONSE_TYPES", "RESPONSE_TYPE_VALUES", "RESPONSE_SEVERITIES", "RESPONSE_SEVERITY_VALUES",
      "DEFAULT_RESPONSE_SEVERITY", "normalizeSeverity", "formatResponseCode", "parseResponseCode",
      "defineResponse", "info", "success", "warning", "error", "defineResponses", "isResponseDictionary",
      "ResponseThrowable", "ResponseCatalog", "globalResponseCatalog", "resetResponseCatalog",
      "resolveResponsesConfig", "loadResponseDictionaries", "ResponsesPlugin", "responsesHealth",
      "ResponsesCliService", "renderCatalogTable", "renderCatalogMarkdown", "renderParsedCode",
      "renderInitTemplate", "parseDomainOption",
    ]) {
      expect((pkg as Record<string, unknown>)[name], name).toBeDefined()
    }
    expect(Object.keys(artifacts).sort()).toEqual(["ResponsesPlugin", "responsesHealth"])
  })

  it("points every package export to an existing file", () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"))
    for (const [subpath, target] of Object.entries(manifest.exports)) {
      if (subpath.includes("*")) {
        expect(fs.existsSync(path.join(root, path.dirname(String(target))))).toBe(true)
        continue
      }
      expect(fs.existsSync(path.join(root, String(target))), subpath).toBe(true)
    }
    expect(fs.existsSync(path.join(root, manifest.raiton.artifacts))).toBe(true)
    expect(fs.existsSync(path.join(root, manifest.raiton.cli))).toBe(true)
    for (const target of Object.values(manifest.bin)) {
      expect(fs.existsSync(path.join(root, String(target)))).toBe(true)
    }
  })

  it("ships aligned bilingual documentation with language selectors", () => {
    const english = fs.readFileSync(path.join(root, "README.md"), "utf8")
    const french = fs.readFileSync(path.join(root, "README.fr.md"), "utf8")
    expect(english).toContain("**English** | [Français](./README.fr.md)")
    expect(french).toContain("[English](./README.md) | **Français**")
    for (const name of ["format", "usage", "cli", "errors"]) {
      const en = fs.readFileSync(path.join(root, "docs", `${name}.md`), "utf8")
      const fr = fs.readFileSync(path.join(root, "docs", `${name}.fr.md`), "utf8")
      expect(en, name).toContain(`[Français](./${name}.fr.md)`)
      expect(fr, name).toContain(`[English](./${name}.md)`)
    }
    expect(fs.existsSync(path.join(root, "README.en.md"))).toBe(false)
    for (const file of ["AGENTS.md", "CHANGELOG.md", "llms.txt"]) {
      expect(fs.existsSync(path.join(root, file)), file).toBe(true)
    }
    expect(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8")).toContain("0.1.0-beta.1")
  })
})
