**English** | [Français](./usage.fr.md)

# Usage and integration

## Declaring a dictionary

```ts
import {defineResponses, error, info, success, warning} from "@raiton/responses"

export const AuthResponses = defineResponses({
  name: "auth",
  domain: 0x001,
  entries: {
    invalidCredentials: error({status: 401, message: "Invalid credentials"}),
    emailTaken: warning({status: 409, message: "Email already taken", severity: "low"}),
    registered: success({status: 201, message: "Account created", metadata: {docsUrl: "https://docs/auth#register"}}),
    sessionRefreshed: info({status: 200, message: "Session refreshed"}),
    accountLocked: error({status: 423, message: "Account locked", severity: "critical", id: 0x010}),
  },
})
```

Each entry accepts:

- `status`: HTTP status between 100 and 599 (required);
- `message`: non-empty default message (required);
- `severity`: named severity or numeric value `0x0`–`0xF` (optional, defaults by type);
- `id`: explicit local identifier `0x001`–`0xFFF` (optional);
- `metadata`: frozen additional Raiton metadata such as `docsUrl` or `tags` (optional).

The dictionary `name` is required and unique in a catalog. Parsing, allocation
and validation happen at definition time; entries, metadata and the dictionary
are frozen.

### Identifier allocation

Explicit `id` values are reserved first. Entries without `id` then receive, in
declaration order, the lowest free identifier starting at `0x001`. In the example
above `accountLocked` owns `0x010`; the other entries receive `0x001` to `0x004`.
Use explicit identifiers for public contracts whose declaration order may change.

## Calling responses

Direct call style:

```ts
return AuthResponses.invalidCredentials({field: "password"})
```

Generic style:

```ts
return AuthResponses.respond("invalidCredentials", {field: "password"}, {
  message: "Identifiants invalides",
  metadata: {requestId: "req-42"},
})
```

Both call `RaitonResponses` with the entry status, message and metadata. The
response envelope contains `statusCode`, `message`, `data`, `code`, `type`,
`severity`, `severityValue` and `error`. `data` defaults to `null` when omitted.
`error` is `true` only for type `error` and cannot be overridden.

### Overrides and reserved keys

Call options may override `message` and add `metadata`. Reserved metadata keys
are forbidden in both entry metadata and call metadata:

`statusCode`, `message`, `data`, `code`, `type`, `severity`, `severityValue`,
`error`, `errorStack`.

An attempt raises `RESPONSES_METADATA_INVALID`. Entry keys that collide with the
dictionary API (`kind`, `name`, `domain`, `size`, `entries`, `has`, `get`,
`respond`, `throw`, `catalog`) are rejected with `RESPONSES_ENTRY_INVALID`.

### Throwing responses

```ts
AuthResponses.invalidCredentials.throw({field: "password"})
// or
AuthResponses.throw("invalidCredentials", {field: "password"})
```

`ResponseThrowable` extends Raiton's `ThrowableResponse` and overrides
`render()` so the complete envelope, including `code`, `type` and `severity`, is
preserved when Raiton catches it.

## Catalog

```ts
import {AuthResponses} from "./source/responses.ts"
import {BillingResponses} from "./source/billing-responses.ts"
import {ResponseCatalog} from "@raiton/responses"

const catalog = new ResponseCatalog()
catalog.register(AuthResponses).register(BillingResponses)

catalog.has("auth")                        // true
catalog.get("0x4B001001")                  // entry or undefined
catalog.find("auth", "invalidCredentials") // entry or undefined
catalog.catalog()                          // {version: 1, entries: [...]}
catalog.validate()                         // throws ResponseError on drift
```

Registering the same dictionary reference again is idempotent. A different
dictionary with the same `name` raises `RESPONSES_DICTIONARY_NAME_COLLISION`; a
dictionary reusing a domain raises `RESPONSES_DOMAIN_COLLISION`. Entries are
indexed by code and by `(dictionaryName, key)`.

## Loading dictionaries and plugin

`loadResponseDictionaries(files, workdir?)` imports modules, collects dictionary
exports (default first, then named exports sorted, arrays and object values),
deduplicates by reference and returns the dictionaries.

The Artifact Bridge discovers `ResponsesPlugin` from `source/artifacts.ts`. The
plugin reads `responses.dictionaries` from `RaitonConfig.toObject()`, registers
them in `globalResponseCatalog` and fails closed on any invalid definition or
collision during `setup()`. `responsesHealth()` validates the global catalog and
returns a `healthy`/`unhealthy` report.

```ts
// raiton.config.ts
import {AuthResponses} from "./source/responses.ts"

export default {
  responses: {
    dictionaries: [AuthResponses],
  },
}
```

## Migrating from ad hoc codes

1. Assign a domain to the module or application (`0x001`–`0xFFE`) and document
   it in your domain registry.
2. Translate existing error catalogues into `defineResponses` entries with the
   same HTTP status and default message; pin explicit `id` values for published
   codes.
3. Replace custom response construction with `Dictionary.entry(data)` or
   `Dictionary.throw(...)`.
4. Update clients to read `code`, `type` and `severity` from the response
   envelope instead of parsing message text.
