**English** | [Français](./README.fr.md)

# @raiton/responses

Typed response dictionaries and 32-bit response codes for the Raiton framework.
Declare each endpoint response once, call it through `RaitonResponses`, and expose
a stable, readable `code`, `type`, `severity` and `error` contract to clients.

## Quick start

```bash
bun add @raiton/responses
```

```ts
import {defineResponses, error, info, success, warning} from "@raiton/responses"

export const AuthResponses = defineResponses({
  name: "auth",
  domain: 0x001,
  entries: {
    invalidCredentials: error({status: 401, message: "Invalid credentials"}),
    emailTaken: warning({status: 409, message: "Email already taken", severity: "low"}),
    registered: success({status: 201, message: "Account created"}),
    sessionRefreshed: info({status: 200, message: "Session refreshed"}),
    accountLocked: error({status: 423, message: "Account locked", severity: "critical"}),
  },
})
```

In a controller:

```ts
return AuthResponses.invalidCredentials({field: "password"})
```

The response is a regular `RaitonResponses` envelope extended with the response
metadata:

```json
{
  "statusCode": 401,
  "message": "Invalid credentials",
  "data": {"field": "password"},
  "code": "0x4B001001",
  "type": "error",
  "severity": "high",
  "severityValue": 11,
  "error": true
}
```

## Objective

`@raiton/responses` gives every Raiton endpoint one declarative dictionary of
responses. The code carries the response type, severity, domain and local
identifier; the dictionary carries the HTTP status, default message and optional
metadata. `RaitonResponses` remains the response builder and the transport stays
Raiton's responsibility.

The Bolt is deliberately small: no persistence, no routes, no CQRS, no GraphQL,
no queue and no external peer dependency.

## Response code formula

```text
0x T G D D D C C C
   │ │ └─ domain / namespace (12 bits, 0x000–0xFFF)
   │ └─── severity            (4 bits,  0x0–0xF)
   └───── type                (4 bits,  0x1–0x4)
```

- Types: `1` info, `2` success, `3` warning, `4` error.
- Named severities: `none=0x0`, `low=0x3`, `moderate=0x7`, `high=0xB`, `critical=0xF`.
  Any numeric value `0x0`–`0xF` is valid and renders as `0xN` when unnamed.
- Local identifiers are `0x001`–`0xFFF`; explicit identifiers are reserved first,
  then entries without `id` receive the lowest free identifier in declaration order.
- Codes always render as eight uppercase hex digits, e.g. `0x4F001001`.

See [docs/format.md](./docs/format.md) for the complete bit table, domain registry
and examples.

## Dictionary API

Each entry helper (`info`, `success`, `warning`, `error`) accepts `{status, message,
severity?, id?, metadata?}`. A dictionary exposes:

- callable methods for every entry: `AuthResponses.invalidCredentials(data?, options?)`;
- `.throw(key, data?, options?)` and `entry.throw(...)` for `ResponseThrowable`;
- `.respond(key, data?, options?)`, `.get(key)`, `.has(key)`, `.catalog()`.

Call options can override `message` and add `metadata`, but never `code`, `type`,
`severity`, `severityValue`, `statusCode`, `data` or `error`. Reserved metadata
keys are rejected with `RESPONSES_METADATA_INVALID`.

## Raiton integration

- `AuthResponses.invalidCredentials(data)` calls `RaitonResponses(message, data ?? null,
  status, metadata)` and returns its envelope.
- `AuthResponses.invalidCredentials.throw(data)` (or `AuthResponses.throw(...)`)
  raises a `ResponseThrowable` whose `render()` keeps the complete metadata.
- `isResponseDictionary(value)` identifies dictionaries for loaders and plugins.

## Artifact Bridge and plugin

`package.json` declares `raiton.artifacts` → `source/artifacts.ts` and
`raiton.cli` → `main.console.ts`. The Artifact Bridge discovers `ResponsesPlugin`
without manual registration. The plugin reads `responses.dictionaries` from the
Raiton project configuration, registers them in the global catalog and fails
closed on any invalid definition or collision. It mounts no route, table, queue
or job and emits no lifecycle event in v1.

```ts
// raiton.config.ts
import {AuthResponses} from "./source/responses.ts"

export default {
  responses: {
    dictionaries: [AuthResponses],
  },
}
```

`ResponseCatalog` can also be used directly to combine dictionaries, detect
duplicate names/domains/codes and export a JSON snapshot. `source/artifacts.ts`
exports only `ResponsesPlugin` and `responsesHealth`.

## CLI

```bash
raiton responses init --name auth --domain 0x001
raiton responses list --file source/responses.ts --json
raiton responses validate --file source/responses.ts
raiton responses parse 0x4B001001 --json
raiton responses docs --file source/responses.ts
```

The standalone binary is `bunx raiton-responses`. `--interactive` prompts for
`init` on a real terminal; every command supports `--json`. Exit codes: `0`
success, `1` validation/runtime error, `2` invalid usage or refused overwrite.
See [docs/cli.md](./docs/cli.md).

## Documentation

- [Response code format](./docs/format.md)
- [Usage and integration](./docs/usage.md)
- [CLI reference](./docs/cli.md)
- [Error catalogue](./docs/errors.md)

## Tests

```bash
bun install
bun run typecheck
bun test tests
```

## License

MIT
