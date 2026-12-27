[English](./README.md) | **Français**

# @raiton/responses

Dictionnaires de réponses typés et codes de réponse 32 bits pour le framework
Raiton. Déclarez chaque réponse d'endpoint une seule fois, appelez-la via
`RaitonResponses` et exposez aux clients un contrat stable et lisible avec
`code`, `type`, `severity` et `error`.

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

Dans un contrôleur :

```ts
return AuthResponses.invalidCredentials({field: "password"})
```

La réponse est une enveloppe `RaitonResponses` classique étendue avec les
métadonnées de réponse :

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

## Objectif

`@raiton/responses` donne à chaque endpoint Raiton un dictionnaire déclaratif
unique de réponses. Le code porte le type, la gravité, le domaine et
l'identifiant local de la réponse ; le dictionnaire porte le statut HTTP, le
message par défaut et les métadonnées optionnelles. `RaitonResponses` reste le
constructeur de réponse et le transport demeure la responsabilité de Raiton.

Le Bolt reste volontairement léger : pas de persistance, pas de route, pas de
CQRS, pas de GraphQL, pas de file et aucune dépendance peer externe.

## Formule du code de réponse

```text
0x T G D D D C C C
   │ │ └─ domaine / namespace (12 bits, 0x000–0xFFF)
   │ └─── gravité              (4 bits,  0x0–0xF)
   └───── type                 (4 bits,  0x1–0x4)
```

- Types : `1` info, `2` success, `3` warning, `4` error.
- Gravités nommées : `none=0x0`, `low=0x3`, `moderate=0x7`, `high=0xB`, `critical=0xF`.
  Toute valeur numérique `0x0`–`0xF` est valide et rendue `0xN` si elle n'a pas de nom.
- Les identifiants locaux vont de `0x001` à `0xFFF` ; les identifiants explicites
  sont réservés d'abord, puis les entrées sans `id` reçoivent le plus petit
  identifiant libre dans l'ordre de déclaration.
- Les codes sont toujours rendus sur huit chiffres hexadécimaux majuscules, par
  exemple `0x4F001001`.

Voir [docs/format.fr.md](./docs/format.fr.md) pour le tableau complet des bits,
le registre des domaines et les exemples.

## API du dictionnaire

Chaque helper d'entrée (`info`, `success`, `warning`, `error`) accepte
`{status, message, severity?, id?, metadata?}`. Un dictionnaire expose :

- des méthodes appelables pour chaque entrée : `AuthResponses.invalidCredentials(data?, options?)` ;
- `.throw(key, data?, options?)` et `entry.throw(...)` pour `ResponseThrowable` ;
- `.respond(key, data?, options?)`, `.get(key)`, `.has(key)`, `.catalog()`.

Les options d'appel permettent de surcharger `message` et d'ajouter des
`metadata`, jamais `code`, `type`, `severity`, `severityValue`, `statusCode`,
`data` ou `error`. Les clés de métadonnées réservées sont refusées avec
`RESPONSES_METADATA_INVALID`.

## Intégration Raiton

- `AuthResponses.invalidCredentials(data)` appelle `RaitonResponses(message, data ?? null,
  status, metadata)` et retourne son enveloppe.
- `AuthResponses.invalidCredentials.throw(data)` (ou `AuthResponses.throw(...)`)
  lève une `ResponseThrowable` dont `render()` conserve toutes les métadonnées.
- `isResponseDictionary(value)` identifie les dictionnaires pour les chargeurs et
  le plugin.

## Artifact Bridge et plugin

`package.json` déclare `raiton.artifacts` → `source/artifacts.ts` et
`raiton.cli` → `main.console.ts`. L'Artifact Bridge découvre `ResponsesPlugin`
sans enregistrement manuel. Le plugin lit `responses.dictionaries` dans la
configuration du projet Raiton, enregistre les dictionnaires dans le catalogue
global et échoue en fail-closed sur toute définition invalide ou collision. Il
ne monte aucune route, table, file ou tâche et n'émet aucun événement de cycle
de vie en v1.

```ts
// raiton.config.ts
import {AuthResponses} from "./source/responses.ts"

export default {
  responses: {
    dictionaries: [AuthResponses],
  },
}
```

`ResponseCatalog` peut aussi être utilisé directement pour combiner des
dictionnaires, détecter les noms/domaines/codes en double et exporter un
instantané JSON. `source/artifacts.ts` exporte uniquement `ResponsesPlugin` et
`responsesHealth`.

## CLI

```bash
raiton responses init --name auth --domain 0x001
raiton responses list --file source/responses.ts --json
raiton responses validate --file source/responses.ts
raiton responses parse 0x4B001001 --json
raiton responses docs --file source/responses.ts
```

Le binaire autonome est `bunx raiton-responses`. `--interactive` pose les
questions de `init` sur un vrai terminal ; chaque commande supporte `--json`.
Codes de sortie : `0` succès, `1` erreur de validation/exécution, `2` usage
invalide ou écrasement refusé. Voir [docs/cli.fr.md](./docs/cli.fr.md).

## Documentation

- [Format des codes de réponse](./docs/format.fr.md)
- [Utilisation et intégration](./docs/usage.fr.md)
- [Référence CLI](./docs/cli.fr.md)
- [Catalogue d'erreurs](./docs/errors.fr.md)

## Tests

```bash
bun install
bun run typecheck
bun test tests
```

## Licence

MIT
