import {RESPONSES_ERRORS, ResponseError} from "./errors.ts"

export const RESPONSE_TYPES = ["info", "success", "warning", "error"] as const
export type ResponseType = (typeof RESPONSE_TYPES)[number]

export const RESPONSE_TYPE_VALUES: Readonly<Record<ResponseType, number>> = {
  info: 0x1,
  success: 0x2,
  warning: 0x3,
  error: 0x4,
}

export const RESPONSE_SEVERITIES = ["none", "low", "moderate", "high", "critical"] as const
export type ResponseSeverityName = (typeof RESPONSE_SEVERITIES)[number]

export const RESPONSE_SEVERITY_VALUES: Readonly<Record<ResponseSeverityName, number>> = {
  none: 0x0,
  low: 0x3,
  moderate: 0x7,
  high: 0xB,
  critical: 0xF,
}

export type ResponseSeverity = ResponseSeverityName | number

export const DEFAULT_RESPONSE_SEVERITY: Readonly<Record<ResponseType, ResponseSeverityName>> = {
  info: "none",
  success: "none",
  warning: "moderate",
  error: "high",
}

export interface ResponseCodeParts {
  type: ResponseType
  severity?: ResponseSeverity
  domain: number
  localCode: number
}

export interface ParsedResponseCode {
  value: number
  hex: string
  type: ResponseType
  severity: string
  severityValue: number
  domain: number
  localCode: number
}

export interface NormalizedSeverity {
  severity: string
  severityValue: number
}

const MAX_UINT32 = 0xFFFFFFFF
const DOMAIN_MAX = 0xFFF
const LOCAL_CODE_MIN = 0x001
const LOCAL_CODE_MAX = 0xFFF
const SEVERITY_MIN = 0x0
const SEVERITY_MAX = 0xF

function isResponseType(value: unknown): value is ResponseType {
  return typeof value === "string" && (RESPONSE_TYPES as readonly string[]).includes(value)
}

function severityNameFor(value: number): string | undefined {
  return RESPONSE_SEVERITIES.find(name => RESPONSE_SEVERITY_VALUES[name] === value)
}

export function normalizeSeverity(
  severity: ResponseSeverity | undefined,
  type: ResponseType,
): NormalizedSeverity {
  if (!isResponseType(type)) {
    throw new ResponseError(RESPONSES_ERRORS.TYPE_INVALID, {type})
  }
  if (severity === undefined) {
    const name = DEFAULT_RESPONSE_SEVERITY[type]
    return {severity: name, severityValue: RESPONSE_SEVERITY_VALUES[name]}
  }
  let value: number
  if (typeof severity === "string") {
    if (!(RESPONSE_SEVERITIES as readonly string[]).includes(severity)) {
      throw new ResponseError(RESPONSES_ERRORS.SEVERITY_INVALID, {severity})
    }
    value = RESPONSE_SEVERITY_VALUES[severity as ResponseSeverityName]
  } else {
    value = severity
  }
  if (!Number.isInteger(value) || value < SEVERITY_MIN || value > SEVERITY_MAX) {
    throw new ResponseError(RESPONSES_ERRORS.SEVERITY_INVALID, {severity})
  }
  return {
    severity: severityNameFor(value) ?? `0x${value.toString(16).toUpperCase()}`,
    severityValue: value,
  }
}

export function formatResponseCode(parts: ResponseCodeParts): string {
  if (!isResponseType(parts?.type)) {
    throw new ResponseError(RESPONSES_ERRORS.TYPE_INVALID, {type: parts?.type})
  }
  const {severityValue} = normalizeSeverity(parts.severity, parts.type)
  if (!Number.isInteger(parts.domain) || parts.domain < 0 || parts.domain > DOMAIN_MAX) {
    throw new ResponseError(RESPONSES_ERRORS.DOMAIN_INVALID, {domain: parts.domain, max: DOMAIN_MAX})
  }
  if (!Number.isInteger(parts.localCode) || parts.localCode < LOCAL_CODE_MIN || parts.localCode > LOCAL_CODE_MAX) {
    throw new ResponseError(RESPONSES_ERRORS.LOCAL_CODE_INVALID, {
      localCode: parts.localCode,
      min: LOCAL_CODE_MIN,
      max: LOCAL_CODE_MAX,
    })
  }
  const value = (
    (RESPONSE_TYPE_VALUES[parts.type] << 28)
    | (severityValue << 24)
    | (parts.domain << 12)
    | parts.localCode
  ) >>> 0
  return `0x${value.toString(16).toUpperCase().padStart(8, "0")}`
}

export function parseResponseCode(code: string | number): ParsedResponseCode {
  let value: number
  if (typeof code === "string") {
    if (!/^0x[0-9A-Fa-f]{1,8}$/.test(code)) {
      throw new ResponseError(RESPONSES_ERRORS.CODE_INVALID, {code})
    }
    value = Number.parseInt(code.slice(2), 16)
  } else if (typeof code === "number") {
    value = code
  } else {
    throw new ResponseError(RESPONSES_ERRORS.CODE_INVALID, {code})
  }
  if (!Number.isInteger(value) || value < 0 || value > MAX_UINT32) {
    throw new ResponseError(RESPONSES_ERRORS.CODE_INVALID, {code})
  }
  const typeValue = (value >>> 28) & 0xF
  const severityValue = (value >>> 24) & 0xF
  const domain = (value >>> 12) & 0xFFF
  const localCode = value & 0xFFF
  const type = RESPONSE_TYPES.find(name => RESPONSE_TYPE_VALUES[name] === typeValue)
  if (!type) {
    throw new ResponseError(RESPONSES_ERRORS.TYPE_INVALID, {code, typeValue})
  }
  if (localCode < LOCAL_CODE_MIN) {
    throw new ResponseError(RESPONSES_ERRORS.LOCAL_CODE_INVALID, {code, localCode})
  }
  const hex = `0x${value.toString(16).toUpperCase().padStart(8, "0")}`
  return {
    value,
    hex,
    type,
    severity: severityNameFor(severityValue) ?? `0x${severityValue.toString(16).toUpperCase()}`,
    severityValue,
    domain,
    localCode,
  }
}
