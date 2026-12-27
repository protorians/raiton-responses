**English** | [Français](./cli.fr.md)

# CLI reference

The CLI is available through `raiton responses ...` inside a Raiton project and
as the standalone binary `raiton-responses` / `bunx raiton-responses`.

Every command supports `--json`. Errors are written to stderr; in JSON mode the
payload is the `ResponseError` JSON object. Exit codes are:

| Code | Meaning |
|---|---|
| `0` | Success |
| `1` | Validation or runtime error |
| `2` | Invalid usage, invalid domain or refused overwrite |

## `init`

Scaffolds a response dictionary file.

```bash
raiton responses init --name auth --domain 0x001
raiton responses init --name auth --domain 0x001 --file source/responses.ts --force
raiton responses init --interactive
```

| Option | Description |
|---|---|
| `--name <name>` | Dictionary name (default `app`) |
| `--domain <0xNNN>` | Domain `0x000`–`0xFFF`; required unless `--interactive` is used on a TTY |
| `--dir <dir>` | Target directory (default `.`) |
| `--file <file>` | Target file relative to `--dir` (default `source/responses.ts`) |
| `--force` | Replace an existing file; without it an existing file fails with `RESPONSES_FILE_EXISTS` |
| `--interactive` | Prompt for missing values on a real terminal |
| `--json` | JSON output |

The generated file imports `defineResponses`, `error`, `info`, `success` and
`warning` from `@raiton/responses` and exports `<PascalName>Responses`.

## `list`

Lists declared responses.

```bash
raiton responses list --file source/responses.ts
raiton responses list --file source/auth.ts --file source/billing.ts --json
```

`--file <path>` is repeatable and defaults to `source/responses.ts`. JSON output
is the catalog snapshot `{version: 1, entries: [...]}`.

## `validate`

Loads dictionaries into a fresh catalog, checks collisions and validates every
code.

```bash
raiton responses validate --file source/responses.ts --json
```

Success JSON: `{"valid": true, "dictionaries": 2, "entries": 3}`. A collision or
invalid definition exits with code `1` and a stable `RESPONSES_*` code on stderr.

## `parse <code>`

Decodes a 32-bit response code.

```bash
raiton responses parse 0x4B001001
raiton responses parse 0x4B001001 --json
```

Invalid codes exit with code `1` (`RESPONSES_CODE_INVALID`,
`RESPONSES_TYPE_INVALID` or `RESPONSES_LOCAL_CODE_INVALID`).

## `docs`

Renders the catalog as a Markdown table.

```bash
raiton responses docs --file source/responses.ts
raiton responses docs --file source/responses.ts --json
```

Without `--json` it emits:

```text
| Code | Type | Severity | HTTP | Dictionary | Key | Message |
|---|---|---|---|---|---|---|
```
