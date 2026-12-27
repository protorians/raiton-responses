import {describe, expect, it} from "bun:test"
import {defineResponses, error, info, ResponseError, ResponseThrowable, RESPONSES_ERRORS, success, warning} from "../source/index.ts"

const auth = defineResponses({
  name: "auth",
  domain: 0x001,
  entries: {
    invalidCredentials: error({status: 401, message: "Invalid credentials"}),
    emailTaken: warning({status: 409, message: "Email already taken", severity: "low"}),
    registered: success({status: 201, message: "Account created", metadata: {docsUrl: "https://docs/auth"}}),
    sessionRefreshed: info({status: 200, message: "Session refreshed"}),
    pinned: error({status: 400, message: "Pinned", id: 0x001}),
  },
})

describe("response dictionary", () => {
  it("réserve les id explicites puis alloue les plus petits libres", () => {
    expect(auth.pinned.entry.code).toBe("0x4B001001")
    expect(auth.invalidCredentials.entry.code).toBe("0x4B001002")
    expect(auth.emailTaken.entry.code).toBe("0x33001003")
    expect(auth.registered.entry.code).toBe("0x20001004")
    expect(auth.sessionRefreshed.entry.code).toBe("0x10001005")
    expect(auth.size).toBe(5)
    expect(auth.has("invalidCredentials")).toBe(true)
    expect(auth.get("registered").status).toBe(201)
    expect(auth.catalog().map(entry => entry.key)).toEqual(["invalidCredentials","emailTaken","registered","sessionRefreshed","pinned"])
    expect(Object.isFrozen(auth)).toBe(true)
    expect(Object.isFrozen(auth.entries)).toBe(true)
  })

  it("produit l'enveloppe RaitonResponses exacte et les métadonnées fusionnées", () => {
    expect(auth.invalidCredentials({field: "password"})).toEqual({
      statusCode: 401, message: "Invalid credentials", data: {field: "password"},
      code: "0x4B001002", type: "error", severity: "high", severityValue: 0xB, error: true,
    })
    expect(auth.sessionRefreshed()).toMatchObject({data: null, error: false, severity: "none", severityValue: 0})
    expect(auth.emailTaken()).toMatchObject({error: false, severity: "low", severityValue: 0x3})
    expect(auth.registered(undefined, {message: "Compte créé", metadata: {docsUrl: "https://docs/v2", requestId: "r1"}}))
      .toMatchObject({message: "Compte créé", docsUrl: "https://docs/v2", requestId: "r1"})
  })

  it("refuse les surcharges réservées et les définitions invalides", () => {
    expect(() => auth.invalidCredentials(null, {metadata: {code: "0x00000001"}}))
      .toThrowError(ResponseError)
    try {
      auth.invalidCredentials(null, {metadata: {error: false}})
      throw new Error("expected metadata rejection")
    } catch (error) {
      expect((error as ResponseError).code).toBe(RESPONSES_ERRORS.METADATA_INVALID.code)
    }
    expect(() => defineResponses({name: "bad", domain: 0x001, entries: {get: error({status: 400, message: "x"})}}))
      .toThrowError(ResponseError)
    expect(() => defineResponses({name: "bad", domain: 0x001, entries: {
      a: error({status: 400, message: "a", id: 1}), b: error({status: 400, message: "b", id: 1}),
    }})).toThrowError(ResponseError)
  })

  it("lève une ResponseThrowable qui conserve les métadonnées dans render()", () => {
    try {
      auth.invalidCredentials.throw({field: "password"})
      throw new Error("expected throw")
    } catch (error) {
      expect(error).toBeInstanceOf(ResponseThrowable)
      expect((error as ResponseThrowable).render()).toEqual(auth.invalidCredentials({field: "password"}))
    }
  })
})
