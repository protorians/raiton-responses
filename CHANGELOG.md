# Changelog

All notable changes to `@raiton/responses` are documented here. The format
follows Keep a Changelog and the package uses SemVer.

## 0.1.0-beta.2 — 2026-12-27

### Fixed

- `ResponsesPlugin.setup()` validates dictionary batches before mutating the
  global catalog, leaves no partial registration on failure and only marks the
  scope as mounted after success so a retry works.
- The standalone CLI now outputs `--help`, `--version`, subcommand help and the
  root help on bare invocation instead of exiting silently.

## 0.1.0-beta.1

### Added

- Typed response dictionaries (`defineResponses`, `info`, `success`,
  `warning`, `error`) with 32-bit `0xTGDDDCCC` response codes.
- `RaitonResponses` integration, `ResponseThrowable`, metadata reservation
  checks and automatic local identifier allocation.
- `ResponseCatalog`, global catalog, module loader and configuration
  resolution.
- Fail-closed `ResponsesPlugin` and Artifact Bridge exports.
- CLI commands `init`, `list`, `validate`, `parse` and `docs`, plus the
  standalone `raiton-responses` binary.
- Bilingual English/French documentation and deterministic tests.
