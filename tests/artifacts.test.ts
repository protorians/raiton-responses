import "reflect-metadata"
import {describe, expect, it} from "bun:test"
import fs from "node:fs"
import path from "node:path"
import {resolveArtifacts} from "raiton/core"
import * as artifacts from "../source/artifacts.ts"

describe("artifact bridge", () => {
  it("déclare le point d'entrée et expose le plugin", () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(import.meta.dir, "..", "package.json"), "utf8"))
    expect(manifest.raiton?.artifacts).toBe("./source/artifacts.ts")
    expect(artifacts.ResponsesPlugin).toBeDefined()
    expect(typeof artifacts.responsesHealth).toBe("function")
    const resolved = resolveArtifacts(artifacts)
    expect(resolved.find(artifact => artifact.name === "ResponsesPlugin")?.kind).toBe("plugin")
  })
})
