**English** | [Français](./format.fr.md)

# Response code format

A response code is an unsigned 32-bit integer rendered as eight uppercase
hexadecimal digits prefixed by `0x`:

```text
0x T G D D D C C C
   │ │ └─ domain / namespace (12 bits, 0x000–0xFFF)
   │ └─── severity            (4 bits,  0x0–0xF)
   └───── type                (4 bits,  0x1–0x4)
```

## Types

| Nibble | Type | Meaning |
|---|---|---|
| `0x1` | `info` | Neutral information |
| `0x2` | `success` | Successful operation |
| `0x3` | `warning` | Warning or partial result |
| `0x4` | `error` | Business or technical failure |

`0x0` and `0x5`–`0xF` are reserved for future types and rejected by the parser.

## Severity

Severity is a hexadecimal digit from `0x0` (none) to `0xF` (critical). Five
named presets are provided:

| Name | Value | Typical use |
|---|---|---|
| `none` | `0x0` | Success or information without impact |
| `low` | `0x3` | Important information, minor warning |
| `moderate` | `0x7` | Warning to monitor |
| `high` | `0xB` | Normal error |
| `critical` | `0xF` | Serious error, blocking incident |

Defaults by type: `info` → `none`, `success` → `none`, `warning` → `moderate`,
`error` → `high`. Any numeric value `0x0`–`0xF` is accepted; values without a
preset name render as `0xN` (e.g. `0x5`) and preserve `severityValue: 5`.

## Domain and local identifier

- **Domain**: 12 bits (`0x000`–`0xFFF`). `0x000` is reserved for the core and
  tests. Allocate one domain per Bolt, module or application in your own
  registry, for example: `0x001` auth, `0x002` users, `0x003` billing. In a
  catalog, one domain belongs to exactly one dictionary.
- **Local identifier**: 12 bits (`0x001`–`0xFFF`), unique within the domain.
  `0x000` is reserved and rejected. Explicit `id` values are reserved first;
  entries without `id` receive the lowest free identifier starting at `0x001`
  in declaration order. Pin public entries with an explicit `id` when order may
  change.

## Examples

| Declaration | Code |
|---|---|
| Error, critical, domain `0x001`, entry `0x001` | `0x4F001001` |
| Error, high (default), domain `0x001`, entry `0x002` | `0x4B001002` |
| Error, low, domain `0x001`, entry `0x003` | `0x43001003` |
| Warning, moderate (default), domain `0x001`, entry `0x004` | `0x37001004` |
| Success, none (default), domain `0x002`, entry `0x001` | `0x20002001` |
| Info, low, domain `0x001`, entry `0x005` | `0x13001005` |

## Parsing

`parseResponseCode` accepts a `0x`-prefixed string of 1–8 hex digits or an
integer, and returns a frozen-compatible descriptor:

```ts
parseResponseCode("0x4F001001")
// {
//   value: 0x4f001001,
//   hex: "0x4F001001",
//   type: "error",
//   severity: "critical",
//   severityValue: 0xf,
//   domain: 0x001,
//   localCode: 0x001,
// }
```

`formatResponseCode` performs the inverse operation and validates every field.
Malformed strings, values outside 32 bits, reserved types and local code `0x000`
are rejected with stable `RESPONSES_*` error codes.
