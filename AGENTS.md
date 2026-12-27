# AGENTS.md — @raiton/responses

## Purpose

Typed response dictionaries and 32-bit response codes for Raiton endpoints,
built on `RaitonResponses`. No persistence, no routes, no CQRS, no GraphQL, no
queue and no external peer dependency beyond `raiton`.

## Invariants

- Formula: `0xTGDDDCCC` — type `1..4`, severity `0..F`, domain `0x000..0xFFF`,
  local identifier `0x001..0xFFF`; canonical hex is uppercase, 8 digits, `0x`.
- Types: `1` info, `2` success, `3` warning, `4` error. Named severities:
  `none=0x0`, `low=0x3`, `moderate=0x7`, `high=0xB`, `critical=0xF`; numeric
  `0x0..0xF` is valid and renders `0xN` when unnamed.
- Default severities: info/success `none`, warning `moderate`, error `high`.
  `error` is `type === "error"` and is never overridable.
- Local IDs: reserve explicit IDs first, then allocate the lowest free ID from
  `0x001` in declaration order. Public contracts should pin explicit IDs.
- Reserved metadata keys (entry and call metadata): `statusCode`, `message`,
  `data`, `code`, `type`, `severity`, `severityValue`, `error`, `errorStack`.
- Reserved entry keys: `kind`, `name`, `domain`, `size`, `entries`, `has`, `get`,
  `respond`, `throw`, `catalog`.
- Catalog: unique dictionary names and unique domains; same reference is
  idempotent, a different homonym fails closed.
- Plugin: `ResponsesPlugin` registers `responses.dictionaries` from
  `RaitonConfig`, fails closed during `setup()` on invalid definitions or
  collisions, mounts no route/table/queue/job and emits no lifecycle event.
- `source/artifacts.ts` exports only `ResponsesPlugin` and `responsesHealth`.
- Every dictionary uses `RaitonResponses`; throwing uses `ResponseThrowable`
  so metadata survives `render()`.
- No secrets in code, logs, fixtures or examples.
- `specs/` and `.specify/` are local only and never committed.
- Documentation is bilingual: `README.md`/`docs/*.md` in English,
  `README.fr.md`/`docs/*.fr.md` in French. Never create `README.en.md`.
- Development stays on `beta`; never push directly to `main` without validation.
- All error codes are stable `RESPONSES_*` codes listed in `docs/errors.md`.

## Commands

```bash
bun install
bun run typecheck
bun test tests
bun run source/bin/index.ts parse 0x4B001001 --json
```

## Key files

- `source/codec.ts` — formula, formatting, parsing, severity normalization.
- `source/errors.ts` — stable `RESPONSES_*` catalogue and `ResponseError`.
- `source/dictionary.ts` — `defineResponses`, entry helpers, validation, calls.
- `source/throwable.ts` — `ResponseThrowable` with preserved envelope.
- `source/catalog.ts` — `ResponseCatalog`, global catalog, snapshots.
- `source/config.ts` — package constants, config resolution, module loader.
- `source/plugin.ts` / `source/artifacts.ts` — Artifact Bridge plugin and health.
- `source/cli/`, `source/commands/`, `source/bin/`, `main.console.ts` — CLI.
- `tests/` — deterministic Bun suite and fixtures.

## Documentation

- `README.md` / `README.fr.md`
- `docs/format.md` / `docs/format.fr.md`
- `docs/usage.md` / `docs/usage.fr.md`
- `docs/cli.md` / `docs/cli.fr.md`
- `docs/errors.md` / `docs/errors.fr.md`
