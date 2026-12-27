[English](./errors.md) | **Français**

# Catalogue d'erreurs

Toutes les erreurs levées par `@raiton/responses` sont des instances
`ResponseError` avec un `code` stable, un `status` orienté HTTP, des `details`
optionnels et un `docsUrl`. La sortie JSON de la CLI projette `toJSON()` :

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

| Code | Statut | Description |
|---|---|---|
| `RESPONSES_CODE_INVALID` | 500 | Le code de réponse est mal formé ou hors de la plage 32 bits. |
| `RESPONSES_DOMAIN_INVALID` | 500 | Le domaine de réponse sort de `0x000`–`0xFFF`. |
| `RESPONSES_LOCAL_CODE_INVALID` | 500 | L'identifiant local sort de `0x001`–`0xFFF` ou la plage locale est épuisée. |
| `RESPONSES_TYPE_INVALID` | 500 | Le nibble de type n'est pas `info`, `success`, `warning` ou `error`. |
| `RESPONSES_SEVERITY_INVALID` | 500 | Le nom ou la valeur numérique de gravité est invalide. |
| `RESPONSES_ENTRY_INVALID` | 500 | Une définition d'entrée, clé, statut, message ou option d'appel est invalide. |
| `RESPONSES_METADATA_INVALID` | 500 | Les métadonnées ne sont pas un objet ou contiennent une clé réservée. |
| `RESPONSES_CODE_COLLISION` | 500 | Un identifiant local/code est déjà utilisé. |
| `RESPONSES_DOMAIN_COLLISION` | 500 | Le domaine appartient déjà à un autre dictionnaire du catalogue. |
| `RESPONSES_DICTIONARY_NAME_COLLISION` | 500 | Le nom de dictionnaire est déjà enregistré dans le catalogue. |
| `RESPONSES_DICTIONARY_INVALID` | 500 | Le dictionnaire, la configuration, le fichier ou le module importé est invalide. |
| `RESPONSES_FILE_EXISTS` | 409 | Le fichier cible existe déjà et `--force` n'a pas été fourni. |
| `RESPONSES_USAGE_INVALID` | 400 | L'usage CLI, l'option de domaine, la commande ou un argument requis est invalide. |
| `RESPONSES_INTERNAL_ERROR` | 500 | Une erreur d'exécution inattendue est survenue. |
