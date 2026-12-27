[English](./format.md) | **Français**

# Format des codes de réponse

Un code de réponse est un entier non signé 32 bits rendu sous forme de huit
chiffres hexadécimaux majuscules préfixés par `0x` :

```text
0x T G D D D C C C
   │ │ └─ domaine / namespace (12 bits, 0x000–0xFFF)
   │ └─── gravité              (4 bits,  0x0–0xF)
   └───── type                 (4 bits,  0x1–0x4)
```

## Types

| Nibble | Type | Signification |
|---|---|---|
| `0x1` | `info` | Information neutre |
| `0x2` | `success` | Opération réussie |
| `0x3` | `warning` | Avertissement ou résultat partiel |
| `0x4` | `error` | Échec métier ou technique |

`0x0` et `0x5`–`0xF` sont réservés pour de futurs types et refusés par le parseur.

## Gravité

La gravité est un chiffre hexadécimal de `0x0` (aucune) à `0xF` (critique). Cinq
noms prédéfinis sont fournis :

| Nom | Valeur | Usage typique |
|---|---|---|
| `none` | `0x0` | Succès ou information sans enjeu |
| `low` | `0x3` | Information importante, avertissement léger |
| `moderate` | `0x7` | Avertissement à surveiller |
| `high` | `0xB` | Erreur normale |
| `critical` | `0xF` | Erreur grave, incident bloquant |

Défauts par type : `info` → `none`, `success` → `none`, `warning` → `moderate`,
`error` → `high`. Toute valeur numérique `0x0`–`0xF` est acceptée ; une valeur
sans nom prédéfini est rendue `0xN` (par exemple `0x5`) et conserve
`severityValue: 5`.

## Domaine et identifiant local

- **Domaine** : 12 bits (`0x000`–`0xFFF`). `0x000` est réservé au cœur et aux
  tests. Attribuez un domaine par Bolt, module ou application dans votre propre
  registre, par exemple : `0x001` auth, `0x002` utilisateurs, `0x003` facturation.
  Dans un catalogue, un domaine appartient à un seul dictionnaire.
- **Identifiant local** : 12 bits (`0x001`–`0xFFF`), unique dans le domaine.
  `0x000` est réservé et refusé. Les `id` explicites sont réservés d'abord ; les
  entrées sans `id` reçoivent le plus petit identifiant libre à partir de
  `0x001` dans l'ordre de déclaration. Fixez un `id` explicite pour les entrées
  publiques si l'ordre peut changer.

## Exemples

| Déclaration | Code |
|---|---|
| Erreur, critique, domaine `0x001`, entrée `0x001` | `0x4F001001` |
| Erreur, high (défaut), domaine `0x001`, entrée `0x002` | `0x4B001002` |
| Erreur, low, domaine `0x001`, entrée `0x003` | `0x43001003` |
| Avertissement, moderate (défaut), domaine `0x001`, entrée `0x004` | `0x37001004` |
| Succès, none (défaut), domaine `0x002`, entrée `0x001` | `0x20002001` |
| Information, low, domaine `0x001`, entrée `0x005` | `0x13001005` |

## Parsing

`parseResponseCode` accepte une chaîne préfixée `0x` de 1 à 8 chiffres
hexadécimaux ou un entier, et retourne un descripteur :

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

`formatResponseCode` fait l'opération inverse et valide chaque champ. Les
chaînes mal formées, les valeurs hors 32 bits, les types réservés et le code
local `0x000` sont refusés avec des codes d'erreur `RESPONSES_*` stables.
