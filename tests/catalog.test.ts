import {describe, expect, it} from "bun:test"
import * as path from "node:path"
import {defineResponses, error, ResponseCatalog, ResponseError, RESPONSES_ERRORS, resetResponseCatalog, globalResponseCatalog, loadResponseDictionaries, resolveResponsesConfig, success} from "../source/index.ts"

const a = defineResponses({name: "a", domain: 0x010, entries: {ok: success({status: 200, message: "OK"})}})
const b = defineResponses({name: "b", domain: 0x011, entries: {missing: error({status: 404, message: "Missing"})}})

function expectCode(fn: () => unknown, code: string): void {
  try {
    fn()
    throw new Error("expected failure")
  } catch (error) {
    expect(error).toBeInstanceOf(ResponseError)
    expect((error as ResponseError).code).toBe(code)
  }
}

describe("response catalog", () => {
  it("enregistre, cherche par code et par (dictionnaire, clé), et exporte un snapshot", () => {
    const catalog = new ResponseCatalog()
    catalog.register(a).register(b)
    expect(catalog.has("a")).toBe(true)
    expect(catalog.get("0x20010001")?.key).toBe("ok")
    expect(catalog.get(0x4B011001)?.key).toBe("missing")
    expect(catalog.find("b", "missing")?.code).toBe("0x4B011001")
    expect(catalog.list().map(entry => entry.key)).toEqual(["ok", "missing"])
    expect(catalog.catalog()).toEqual({version: 1, entries: catalog.list()})
    expect(catalog.validate()).toBeUndefined()
    catalog.register(a)
    expect(catalog.dictionaries()).toHaveLength(2)
  })

  it("refuse les collisions de nom, de domaine et de code", () => {
    const catalog = new ResponseCatalog()
    catalog.register(a)
    const sameName = defineResponses({name: "a", domain: 0x012, entries: {x: success({status: 200, message: "x"})}})
    const sameDomain = defineResponses({name: "c", domain: 0x010, entries: {x: success({status: 200, message: "x"})}})
    expectCode(() => catalog.register(sameName), RESPONSES_ERRORS.DICTIONARY_NAME_COLLISION.code)
    expectCode(() => catalog.register(sameDomain), RESPONSES_ERRORS.DOMAIN_COLLISION.code)
  })

  it("résout la configuration et charge les dictionnaires exportés par un module", async () => {
    expect(resolveResponsesConfig().dictionaries).toEqual([])
    expect(resolveResponsesConfig({dictionaries: [a]}).dictionaries).toEqual([a])
    expect(() => resolveResponsesConfig({dictionaries: [{} as any]})).toThrowError(ResponseError)
    const file = path.join(import.meta.dir, "fixtures", "dictionaries.ts")
    const loaded = await loadResponseDictionaries([file])
    expect(loaded.map(dictionary => dictionary.name).sort()).toEqual(["sample", "second"])
    await expect(loadResponseDictionaries([file + ".missing"])).rejects.toBeInstanceOf(ResponseError)
  })

  it("expose un catalogue global réinitialisable", () => {
    resetResponseCatalog()
    globalResponseCatalog.register(a)
    expect(globalResponseCatalog.has("a")).toBe(true)
    resetResponseCatalog()
    expect(globalResponseCatalog.has("a")).toBe(false)
  })
})
