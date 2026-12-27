import "reflect-metadata"
import {describe, expect, it} from "bun:test"
import {getHookableMetadata, resolveArtifacts} from "raiton/core"
import * as artifacts from "../source/artifacts.ts"

it("n'expose aucun artefact montable non hookable en v1", () => {
  const resolved = resolveArtifacts(artifacts)
  for (const artifact of resolved.filter(item => item.kind !== "plugin")) {
    expect(getHookableMetadata(artifact.construct), artifact.name).toBeDefined()
  }
  expect(resolved.every(item => item.kind === "plugin")).toBe(true)
})
