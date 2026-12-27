import {describe, expect, it} from "bun:test"
import {formatResponseCode, normalizeSeverity, parseResponseCode, RESPONSES_ERRORS, ResponseError} from "../source/index.ts"

describe("response codec", () => {
  it("formate et parse la formule 0xTGDDDCCC", () => {
    expect(formatResponseCode({type: "error", severity: "critical", domain: 0x001, localCode: 0x001})).toBe("0x4F001001")
    expect(formatResponseCode({type: "error", domain: 0x001, localCode: 0x002})).toBe("0x4B001002")
    expect(formatResponseCode({type: "warning", severity: "moderate", domain: 0x001, localCode: 0x004})).toBe("0x37001004")
    expect(formatResponseCode({type: "success", domain: 0x002, localCode: 0x001})).toBe("0x20002001")
    expect(parseResponseCode("0x4f001001")).toEqual({
      value: 0x4f001001, hex: "0x4F001001", type: "error", severity: "critical",
      severityValue: 0xF, domain: 0x001, localCode: 0x001,
    })
    expect(parseResponseCode(0x4f001001).hex).toBe("0x4F001001")
    expect(parseResponseCode("0x13001005").severity).toBe("low")
  })

  it("accepte les gravités numériques personnalisées", () => {
    expect(normalizeSeverity(0x5, "error")).toEqual({severity: "0x5", severityValue: 0x5})
    expect(formatResponseCode({type: "error", severity: 0x5, domain: 0x001, localCode: 0x001})).toBe("0x45001001")
    expect(parseResponseCode("0x45001001")).toMatchObject({severity: "0x5", severityValue: 0x5})
  })

  it("refuse les codes et champs invalides avec des codes stables", () => {
    const cases: Array<[() => unknown, string]> = [
      [() => parseResponseCode("4F001001"), RESPONSES_ERRORS.CODE_INVALID.code],
      [() => parseResponseCode("0x4F001000"), RESPONSES_ERRORS.LOCAL_CODE_INVALID.code],
      [() => parseResponseCode("0x00000001"), RESPONSES_ERRORS.TYPE_INVALID.code],
      [() => parseResponseCode(-1), RESPONSES_ERRORS.CODE_INVALID.code],
      [() => parseResponseCode(0x100000000), RESPONSES_ERRORS.CODE_INVALID.code],
      [() => formatResponseCode({type: "error", domain: 0x1000, localCode: 1}), RESPONSES_ERRORS.DOMAIN_INVALID.code],
      [() => formatResponseCode({type: "error", domain: 1, localCode: 0}), RESPONSES_ERRORS.LOCAL_CODE_INVALID.code],
      [() => formatResponseCode({type: "error", severity: 0x10, domain: 1, localCode: 1}), RESPONSES_ERRORS.SEVERITY_INVALID.code],
    ]
    for (const [fn, code] of cases) {
      try {
        fn()
        throw new Error("expected failure")
      } catch (error) {
        expect(error).toBeInstanceOf(ResponseError)
        expect((error as ResponseError).code).toBe(code)
      }
    }
  })
})
