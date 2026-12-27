[English](./cli.md) | **Français**

# Référence CLI

La CLI est disponible via `raiton responses ...` dans un projet Raiton et via le
binaire autonome `raiton-responses` / `bunx raiton-responses`.

Chaque commande supporte `--json`. Les erreurs sont écrites sur stderr ; en mode
JSON, la charge utile est l'objet JSON `ResponseError`. Les codes de sortie sont :

| Code | Signification |
|---|---|
| `0` | Succès |
| `1` | Erreur de validation ou d'exécution |
| `2` | Usage invalide, domaine invalide ou écrasement refusé |

## `init`

Échafaude un fichier de dictionnaire de réponses.

```bash
raiton responses init --name auth --domain 0x001
raiton responses init --name auth --domain 0x001 --file source/responses.ts --force
raiton responses init --interactive
```

| Option | Description |
|---|---|
| `--name <name>` | Nom du dictionnaire (défaut `app`) |
| `--domain <0xNNN>` | Domaine `0x000`–`0xFFF` ; requis sauf avec `--interactive` sur un TTY |
| `--dir <dir>` | Répertoire cible (défaut `.`) |
| `--file <file>` | Fichier cible relatif à `--dir` (défaut `source/responses.ts`) |
| `--force` | Remplace un fichier existant ; sans lui, un fichier existant échoue avec `RESPONSES_FILE_EXISTS` |
| `--interactive` | Pose les questions manquantes sur un vrai terminal |
| `--json` | Sortie JSON |

Le fichier généré importe `defineResponses`, `error`, `info`, `success` et
`warning` depuis `@raiton/responses` et exporte `<PascalName>Responses`.

## `list`

Liste les réponses déclarées.

```bash
raiton responses list --file source/responses.ts
raiton responses list --file source/auth.ts --file source/billing.ts --json
```

`--file <path>` est répétable et vaut `source/responses.ts` par défaut. La sortie
JSON est l'instantané du catalogue `{version: 1, entries: [...]}`.

## `validate`

Charge les dictionnaires dans un catalogue neuf, vérifie les collisions et valide
chaque code.

```bash
raiton responses validate --file source/responses.ts --json
```

Succès JSON : `{"valid": true, "dictionaries": 2, "entries": 3}`. Une collision
ou une définition invalide sort avec le code `1` et un code `RESPONSES_*` stable
sur stderr.

## `parse <code>`

Décode un code de réponse 32 bits.

```bash
raiton responses parse 0x4B001001
raiton responses parse 0x4B001001 --json
```

Un code invalide sort avec le code `1` (`RESPONSES_CODE_INVALID`,
`RESPONSES_TYPE_INVALID` ou `RESPONSES_LOCAL_CODE_INVALID`).

## `docs`

Rend le catalogue sous forme de tableau Markdown.

```bash
raiton responses docs --file source/responses.ts
raiton responses docs --file source/responses.ts --json
```

Sans `--json`, la sortie commence par :

```text
| Code | Type | Severity | HTTP | Dictionary | Key | Message |
|---|---|---|---|---|---|---|
```
