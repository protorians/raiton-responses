import {describe, expect, it} from "bun:test"
import fs from "node:fs"
import path from "node:path"
import * as pkg from "../source/index.ts"
const root = path.join(import.meta.dir, "..")

describe("bootstrap", () => {
  it("déclare l'identité, les points d'entrée Raiton et les exports publics", () => {
    expect(pkg.PACKAGE_NAME).toBe("@raiton/responses")
    expect(pkg.PACKAGE_VERSION).toBe("0.1.0-beta.1")
    const manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"))
    expect(manifest.name).toBe("@raiton/responses")
    expect(manifest.version).toBe("0.1.0-beta.1")
    expect(manifest.raiton).toEqual({cli: "./main.console.ts", artifacts: "./source/artifacts.ts"})
    expect(manifest.bin["raiton-responses"]).toBe("source/bin/index.ts")
    expect(manifest.exports["./plugin"]).toBe("./source/plugin.ts")
    expect(JSON.stringify(manifest)).not.toMatch(/"(workspace:|file:|link:|portal:)/)
  })

  it("livre le workflow, les skills SpecKit et ignore les specs locales", () => {
    const workflow = fs.readFileSync(path.join(root, ".github/workflows/publish.yml"), "utf8")
    expect(workflow).toContain("@raiton/responses")
    expect(workflow).not.toContain("@raiton/auth")
    for (const skill of ["specify","clarify","plan","tasks","implement","analyze","checklist","constitution","converge"]) {
      expect(fs.existsSync(path.join(root, ".agents/skills", `speckit-${skill}`, "SKILL.md"))).toBe(true)
    }
    const ignore = fs.readFileSync(path.join(root, ".gitignore"), "utf8")
    expect(ignore).toContain("specs/")
    expect(ignore).toContain(".specify/")
  })
})
