[English](./usage.md) | **Français**

# Utilisation et intégration

## Déclarer un dictionnaire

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

Chaque entrée accepte :

- `status` : statut HTTP entre 100 et 599 (obligatoire) ;
- `message` : message par défaut non vide (obligatoire) ;
- `severity` : gravité nommée ou valeur numérique `0x0`–`0xF` (optionnel, défaut selon le type) ;
- `id` : identifiant local explicite `0x001`–`0xFFF` (optionnel) ;
- `metadata` : métadonnées Raiton additionnelles figées comme `docsUrl` ou `tags` (optionnel).

Le `name` du dictionnaire est obligatoire et unique dans un catalogue. Le
parsing, l'allocation et la validation ont lieu à la définition ; les entrées,
les métadonnées et le dictionnaire sont figés.

### Allocation des identifiants

Les `id` explicites sont réservés d'abord. Les entrées sans `id` reçoivent
ensuite, dans l'ordre de déclaration, le plus petit identifiant libre à partir de
`0x001`. Dans l'exemple ci-dessus `accountLocked` possède `0x010` ; les autres
entrées reçoivent `0x001` à `0x004`. Utilisez des identifiants explicites pour
les contrats publics dont l'ordre de déclaration peut changer.

## Appeler les réponses

Appel direct :

```ts
return AuthResponses.invalidCredentials({field: "password"})
```

Appel générique :

```ts
return AuthResponses.respond("invalidCredentials", {field: "password"}, {
  message: "Identifiants invalides",
  metadata: {requestId: "req-42"},
})
```

Les deux appellent `RaitonResponses` avec le statut, le message et les
métadonnées de l'entrée. L'enveloppe contient `statusCode`, `message`, `data`,
`code`, `type`, `severity`, `severityValue` et `error`. `data` vaut `null` par
défaut lorsqu'il est omis. `error` vaut `true` uniquement pour le type `error` et
n'est pas surchargeable.

### Surcharges et clés réservées

Les options d'appel peuvent surcharger `message` et ajouter des `metadata`. Les
clés de métadonnées réservées sont interdites dans les métadonnées d'entrée et
d'appel :

`statusCode`, `message`, `data`, `code`, `type`, `severity`, `severityValue`,
`error`, `errorStack`.

Une tentative lève `RESPONSES_METADATA_INVALID`. Les clés d'entrée qui entrent en
collision avec l'API du dictionnaire (`kind`, `name`, `domain`, `size`,
`entries`, `has`, `get`, `respond`, `throw`, `catalog`) sont refusées avec
`RESPONSES_ENTRY_INVALID`.

### Lancer des réponses

```ts
AuthResponses.invalidCredentials.throw({field: "password"})
// ou
AuthResponses.throw("invalidCredentials", {field: "password"})
```

`ResponseThrowable` étend `ThrowableResponse` de Raiton et surcharge `render()`
pour que l'enveloppe complète, y compris `code`, `type` et `severity`, soit
conservée lorsque Raiton l'attrape.

## Catalogue

```ts
import {AuthResponses} from "./source/responses.ts"
import {BillingResponses} from "./source/billing-responses.ts"
import {ResponseCatalog} from "@raiton/responses"

const catalog = new ResponseCatalog()
catalog.register(AuthResponses).register(BillingResponses)

catalog.has("auth")                        // true
catalog.get("0x4B001001")                  // entrée ou undefined
catalog.find("auth", "invalidCredentials") // entrée ou undefined
catalog.catalog()                          // {version: 1, entries: [...]}
catalog.validate()                         // lève ResponseError en cas de dérive
```

Réenregistrer la même référence de dictionnaire est idempotent. Un autre
dictionnaire avec le même `name` lève `RESPONSES_DICTIONARY_NAME_COLLISION` ; un
dictionnaire qui réutilise un domaine lève `RESPONSES_DOMAIN_COLLISION`. Les
entrées sont indexées par code et par `(dictionaryName, key)`.

## Chargement des dictionnaires et plugin

`loadResponseDictionaries(files, workdir?)` importe les modules, collecte les
dictionnaires exportés (default d'abord, puis exports nommés triés, tableaux et
valeurs d'objets), dédoublonne par référence et retourne les dictionnaires.

L'Artifact Bridge découvre `ResponsesPlugin` depuis `source/artifacts.ts`. Le
plugin lit `responses.dictionaries` depuis `RaitonConfig.toObject()`, les
enregistre dans `globalResponseCatalog` et échoue en fail-closed sur toute
définition invalide ou collision pendant `setup()`. `responsesHealth()` valide le
catalogue global et retourne un rapport `healthy`/`unhealthy`.

```ts
// raiton.config.ts
import {AuthResponses} from "./source/responses.ts"

export default {
  responses: {
    dictionaries: [AuthResponses],
  },
}
```

## Migrer depuis des codes maison

1. Attribuez un domaine au module ou à l'application (`0x001`–`0xFFE`) et
   documentez-le dans votre registre de domaines.
2. Traduisez les catalogues d'erreurs existants en entrées `defineResponses`
   avec le même statut HTTP et le même message par défaut ; fixez des `id`
   explicites pour les codes publiés.
3. Remplacez la construction manuelle des réponses par
   `Dictionary.entry(data)` ou `Dictionary.throw(...)`.
4. Mettez à jour les clients pour lire `code`, `type` et `severity` dans
   l'enveloppe plutôt que de parser le texte du message.
