import "reflect-metadata"
import {beforeEach, describe, expect, it} from "bun:test"
import {PluginScope, RaitonConfig} from "raiton/core"
import {defineResponses, error, globalResponseCatalog, resetResponseCatalog, ResponsesPlugin, responsesHealth, success} from "../source/index.ts"

const first = defineResponses({name: "first", domain: 0x020, entries: {ok: success({status: 200, message: "OK"})}})
const collision = defineResponses({name: "other", domain: 0x020, entries: {bad: error({status: 400, message: "Bad"})}})

beforeEach(() => {
  resetResponseCatalog()
  RaitonConfig.reset()
})

describe("ResponsesPlugin", () => {
  it("enregistre les dictionnaires configurés et expose un rapport sain", async () => {
    ;(RaitonConfig.current as any).set("responses", {dictionaries: [first]})
    const scope = new PluginScope()
    await new ResponsesPlugin().setup(scope)
    expect(globalResponseCatalog.has("first")).toBe(true)
    await new ResponsesPlugin().setup(scope)
    expect(globalResponseCatalog.dictionaries()).toHaveLength(1)
    const health = await responsesHealth()
    expect(health).toMatchObject({status: "healthy", package: "@raiton/responses", dictionaries: 1, entries: 1})
    expect(health.checks).toEqual([{name: "catalog", status: "pass"}])
  })

  it("échoue au démarrage en cas de collision (fail-closed)", async () => {
    globalResponseCatalog.register(first)
    ;(RaitonConfig.current as any).set("responses", {dictionaries: [collision]})
    await expect(new ResponsesPlugin().setup(new PluginScope())).rejects.toMatchObject({code: "RESPONSES_DOMAIN_COLLISION"})
  })

  it("ne marque pas le scope et n'enregistre rien si setup échoue, puis permet un retry", async () => {
    const scope = new PluginScope()
    ;(RaitonConfig.current as any).set("responses", {dictionaries: [first, collision]})
    await expect(new ResponsesPlugin().setup(scope)).rejects.toMatchObject({code: "RESPONSES_DOMAIN_COLLISION"})
    expect(globalResponseCatalog.has("first")).toBe(false)
    expect(globalResponseCatalog.has("other")).toBe(false)
    ;(RaitonConfig.current as any).set("responses", {dictionaries: [first]})
    await new ResponsesPlugin().setup(scope)
    expect(globalResponseCatalog.has("first")).toBe(true)
  })
})
