import "reflect-metadata"
import {Plugin} from "raiton/framework"
import {RaitonConfig, type PluginScope} from "raiton/core"
import {globalResponseCatalog, ResponseCatalog} from "./catalog.ts"
import {PACKAGE_NAME, PACKAGE_VERSION, resolveResponsesConfig} from "./config.ts"
import {isResponseError} from "./errors.ts"

export interface ResponsesHealthCheck {
  name: string
  status: "pass" | "fail"
  message?: string
}

export interface ResponsesHealthReport {
  status: "healthy" | "unhealthy"
  package: string
  version: string
  dictionaries: number
  entries: number
  checks: ResponsesHealthCheck[]
}

const mountedScopes = new WeakSet<object>()

/**
 * Idempotent Raiton plugin. It registers configured dictionaries in the
 * global catalog and fails closed on any collision or invalid definition.
 * It mounts no route, table, queue or job.
 */
@Plugin({name: "raiton-responses"})
export class ResponsesPlugin {
  async setup(scope: PluginScope): Promise<void> {
    if (scope && typeof scope === "object" && mountedScopes.has(scope)) return
    const project = RaitonConfig.toObject() as Record<string, any>
    const input = (project.responses ?? {}) as Record<string, any>
    const config = resolveResponsesConfig(input)
    // Validate the complete batch against the current catalog before mutating
    // global state, so a failed setup leaves no partial registration behind.
    const staged = new ResponseCatalog()
    for (const existing of globalResponseCatalog.dictionaries()) staged.register(existing)
    for (const dictionary of config.dictionaries) staged.register(dictionary)
    for (const dictionary of config.dictionaries) globalResponseCatalog.register(dictionary)
    if (scope && typeof scope === "object") mountedScopes.add(scope)
  }
}

export async function responsesHealth(
  catalog: ResponseCatalog = globalResponseCatalog,
): Promise<ResponsesHealthReport> {
  try {
    catalog.validate()
    return {
      status: "healthy",
      package: PACKAGE_NAME,
      version: PACKAGE_VERSION,
      dictionaries: catalog.dictionaries().length,
      entries: catalog.list().length,
      checks: [{name: "catalog", status: "pass"}],
    }
  } catch (error: any) {
    return {
      status: "unhealthy",
      package: PACKAGE_NAME,
      version: PACKAGE_VERSION,
      dictionaries: catalog.dictionaries().length,
      entries: catalog.list().length,
      checks: [{
        name: "catalog",
        status: "fail",
        message: isResponseError(error) ? `${error.code}: ${error.message}` : (error?.message ?? String(error)),
      }],
    }
  }
}
