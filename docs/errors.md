**English** | [Français](./errors.fr.md)

# Error catalogue

All errors raised by `@raiton/responses` are `ResponseError` instances with a
stable `code`, an HTTP-oriented `status`, optional `details` and a `docsUrl`.
CLI JSON output projects `toJSON()`:

```json
{
  "error": true,
  "code": "RESPONSES_DOMAIN_COLLISION",
  "status": 500,
  "message": "Le domaine de réponse est déjà attribué à un autre dictionnaire.",
  "details": {"domain": 16},
  "docsUrl": "https://github.com/protorians/raiton-responses/blob/main/docs/errors.md#responses_domain_collision"
}
```

| Code | Status | Description |
|---|---|---|
| `RESPONSES_CODE_INVALID` | 500 | The response code is malformed or out of 32-bit range. |
| `RESPONSES_DOMAIN_INVALID` | 500 | The response domain is outside `0x000`–`0xFFF`. |
| `RESPONSES_LOCAL_CODE_INVALID` | 500 | The local identifier is outside `0x001`–`0xFFF` or the local range is exhausted. |
| `RESPONSES_TYPE_INVALID` | 500 | The response type nibble is not one of `info`, `success`, `warning`, `error`. |
| `RESPONSES_SEVERITY_INVALID` | 500 | The severity name or numeric value is invalid. |
| `RESPONSES_ENTRY_INVALID` | 500 | A dictionary entry definition, key, status, message or call option is invalid. |
| `RESPONSES_METADATA_INVALID` | 500 | Metadata is not an object or contains a reserved key. |
| `RESPONSES_CODE_COLLISION` | 500 | A local/code identifier is already used. |
| `RESPONSES_DOMAIN_COLLISION` | 500 | The domain is already owned by another dictionary in the catalog. |
| `RESPONSES_DICTIONARY_NAME_COLLISION` | 500 | The dictionary name is already registered in the catalog. |
| `RESPONSES_DICTIONARY_INVALID` | 500 | The dictionary, configuration, file or imported module is invalid. |
| `RESPONSES_FILE_EXISTS` | 409 | The target file already exists and `--force` was not provided. |
| `RESPONSES_USAGE_INVALID` | 400 | CLI usage, domain option, command or required argument is invalid. |
| `RESPONSES_INTERNAL_ERROR` | 500 | An unexpected execution error occurred. |
