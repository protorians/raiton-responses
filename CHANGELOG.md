# Changelog

## 0.1.0-beta.1

- Added typed response dictionaries (`defineResponses`, `info`, `success`,
  `warning`, `error`) with 32-bit `0xTGDDDCCC` response codes.
- Added `RaitonResponses` integration, `ResponseThrowable`, metadata reservation
  checks and automatic local identifier allocation.
- Added `ResponseCatalog`, global catalog, module loader and configuration
  resolution.
- Added fail-closed `ResponsesPlugin` and Artifact Bridge exports.
- Added CLI commands `init`, `list`, `validate`, `parse` and `docs`, plus the
  standalone `raiton-responses` binary.
- Added bilingual English/French documentation and deterministic tests.
