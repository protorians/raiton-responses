import "reflect-metadata"
import {afterEach, describe, expect, it} from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import {ResponsesCliService} from "../source/index.ts"

const dirs: string[] = []
function tempdir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "raiton-responses-cli-"))
  dirs.push(dir)
  return dir
}
afterEach(() => { for (const dir of dirs.splice(0)) fs.rmSync(dir, {recursive: true, force: true}) })

describe("responses CLI", () => {
  it("init échafaude un dictionnaire et refuse d'écraser sans --force", async () => {
    const dir = tempdir()
    const cli = new ResponsesCliService(dir)
    const created = await cli.run(["init", "--name", "auth", "--domain", "0x001", "--json"])
    expect(created.exitCode).toBe(0)
    expect(JSON.parse(created.stdout)).toMatchObject({name: "auth", domain: 0x001, file: "source/responses.ts"})
    const file = fs.readFileSync(path.join(dir, "source", "responses.ts"), "utf8")
    expect(file).toContain("export const AuthResponses = defineResponses({")
    expect(file).toContain("domain: 0x001")
    expect((await cli.run(["init", "--name", "auth", "--domain", "0x001", "--json"])).exitCode).toBe(2)
    const refused = await cli.run(["init", "--name", "auth", "--domain", "0x001", "--json"])
    expect(JSON.parse(refused.stderr!).code).toBe("RESPONSES_FILE_EXISTS")
    expect((await cli.run(["init", "--name", "auth", "--domain", "0x001", "--force", "--json"])).exitCode).toBe(0)
  })

  it("list, validate, docs et parse fonctionnent en JSON et en texte", async () => {
    const cli = new ResponsesCliService(process.cwd())
    const file = path.join(import.meta.dir, "fixtures", "dictionaries.ts")
    const list = await cli.run(["list", "--file", file, "--json"])
    expect(list.exitCode).toBe(0)
    const snapshot = JSON.parse(list.stdout)
    expect(snapshot.version).toBe(1)
    expect(snapshot.entries.map((entry: any) => entry.key)).toEqual(["ok", "failed", "missing"])
    expect(snapshot.entries[1]).toMatchObject({code: "0x4B100002", type: "error", severity: "high", status: 500})
    const validate = await cli.run(["validate", "--file", file, "--json"])
    expect(JSON.parse(validate.stdout)).toEqual({valid: true, dictionaries: 2, entries: 3})
    const docs = await cli.run(["docs", "--file", file])
    expect(docs.stdout).toContain("| Code | Type | Severity | HTTP | Dictionary | Key | Message |")
    expect(docs.stdout).toContain("0x4B100002")
    const textList = await cli.run(["list", "--file", file])
    expect(textList.stdout).toContain("0x4B100002")
    const parsed = await cli.run(["parse", "0x4f001001", "--json"])
    expect(JSON.parse(parsed.stdout)).toMatchObject({hex: "0x4F001001", type: "error", severity: "critical"})
    const bad = await cli.run(["parse", "0x00000001", "--json"])
    expect(bad.exitCode).toBe(1)
    expect(JSON.parse(bad.stderr!).code).toBe("RESPONSES_TYPE_INVALID")
  })

  it("validate échoue en cas de collision de domaine", async () => {
    const cli = new ResponsesCliService(process.cwd())
    const file = path.join(import.meta.dir, "fixtures", "collision-dictionaries.ts")
    const result = await cli.run(["validate", "--file", file, "--json"])
    expect(result.exitCode).toBe(1)
    expect(JSON.parse(result.stderr!).code).toBe("RESPONSES_DOMAIN_COLLISION")
  })

  it("affiche l'aide, la version et l'aide des sous-commandes", async () => {
    const cli = new ResponsesCliService(process.cwd())
    const help = await cli.run(["--help"])
    expect(help.exitCode).toBe(0)
    expect(help.stdout).toContain("Usage: raiton-responses")
    expect(help.stdout).toContain("init")
    expect(help.stdout).toContain("list")
    const version = await cli.run(["--version"])
    expect(version.exitCode).toBe(0)
    expect(version.stdout.trim()).toBe("0.1.0-beta.1")
    const initHelp = await cli.run(["init", "--help"])
    expect(initHelp.exitCode).toBe(0)
    expect(initHelp.stdout).toContain("--domain")
    const bare = await cli.run([])
    expect(bare.exitCode).toBe(0)
    expect(bare.stdout).toContain("Usage: raiton-responses")
  })
})
