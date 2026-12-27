import {ThrowableResponse} from "raiton/framework"
import type {ResponseEnvelope} from "./types.ts"

/**
 * Throwable Raiton response that preserves the full response envelope.
 *
 * Raiton's base ThrowableResponse.render() drops custom metadata, so this
 * subclass keeps `code`, `type`, `severity`, `severityValue` and `error`.
 */
export class ResponseThrowable extends ThrowableResponse {
  private readonly envelope: ResponseEnvelope

  constructor(envelope: ResponseEnvelope) {
    super(envelope as any, envelope.statusCode as any)
    this.name = "ResponseThrowable"
    this.envelope = envelope
  }

  override render(): any {
    return {...this.envelope}
  }
}
