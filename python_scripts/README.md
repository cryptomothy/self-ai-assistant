# Scripts Python pour le traitement des messages

Ce dossier contient les scripts Python utilisés pour filtrer et nettoyer les données de messages de VOTRE_NOM.

## Scripts disponibles

### 1. `filter_messages.py`

**Objectif** : Filtrer les messages pour extraire uniquement ceux de VOTRE_NOM depuis les données brutes.

**Utilisation** :

```bash
cd /Users/timothy.kotzerke/Documents/Projets/test-ai
python3 python_scripts/filter_messages.py
```

**Fonctionnalités** :

- Filtre les messages Messenger où `sender_name = "VOTRE_NOM"`
- Filtre les messages GChat où `creator.name = "VOTRE_NOM"`
- Traite automatiquement tous les fichiers JSON des dossiers source
- Génère des statistiques de filtrage

**Dossiers** :

- **Source** : `messages/training_unfiltered/`
- **Destination** : `messages/training_filtered/`

**Résultats** :

- 213 fichiers Messenger → 194 fichiers avec messages de Timothy (5,619 messages)
- 216 fichiers GChat → 176 fichiers avec messages de Timothy (12,598 messages)
- **Total** : 18,217 messages de Timothy extraits

---

### 2. `clean_messages.py`

**Objectif** : Nettoyer et optimiser les messages filtrés pour l'entraînement.

**Utilisation** :

```bash
cd /Users/timothy.kotzerke/Documents/Projets/test-ai
python3 python_scripts/clean_messages.py
```

**Optimisations appliquées** :

1. **Suppression des métadonnées** : Champs techniques non essentiels
2. **Filtrage des messages système** : Messages de join/leave, changements de statut
3. **Correction d'encodage** : Caractères spéciaux (Ã© → é, Ã´ → ô, etc.)
4. **Normalisation du texte** : Espaces multiples supprimés
5. **Filtrage du contenu vide** : Messages trop courts ou sans contenu significatif

**Dossiers** :

- **Source** : `messages/training_filtered/`
- **Destination** : `messages/training_cleaned/`

**Résultats** :

- Réduction de taille : **75.7%** (14MB → 3.4MB)
- Messages conservés : 17,609/18,217 (96.7%)
- Génération automatique d'un rapport détaillé

---

## Structure des données

### Données originales (training_unfiltered)

Fichiers JSON bruts exportés depuis Messenger et GChat avec toutes les métadonnées.

### Données filtrées (training_filtered)

```json
// Messenger
{
  "participants": [...],
  "messages": [
    {
      "sender_name": "VOTRE_NOM",
      "timestamp_ms": 1685630551534,
      "content": "message original",
      "is_geoblocked_for_viewer": false,
      // ... autres métadonnées
    }
  ],
  "title": "...",
  // ... autres champs
}

// GChat
{
  "messages": [
    {
      "creator": {
        "name": "VOTRE_NOM",
        "email": "timothy.kotzerke@cossette.com",
        // ... autres infos
      },
      "created_date": "Thursday, December 7, 2023 at 3:18:30 PM UTC",
      "text": "message original",
      // ... autres champs
    }
  ]
}
```

### Données nettoyées (training_cleaned)

```json
// Messenger optimisé
{
  "messages": [
    {
      "content": "message nettoyé",
      "timestamp_ms": 1685630551534
    }
  ]
}

// GChat optimisé
{
  "messages": [
    {
      "text": "message nettoyé",
      "created_date": "Thursday, December 7, 2023"
    }
  ]
}
```

---

### 3. `unify_messages.py`

**Objectif** : Unifier les messages des deux plateformes dans un format standardisé unique.

**Utilisation** :

```bash
cd /Users/timothy.kotzerke/Documents/Projets/test-ai
python3 python_scripts/unify_messages.py
```

**Fonctionnalités** :

- Convertit Messenger et GChat vers un format unifié
- Normalise les timestamps et dates
- Génère des IDs uniques pour chaque message
- Crée un fichier maître avec tous les messages triés chronologiquement
- Préserve les métadonnées originales pour traçabilité

**Dossiers** :

- **Source** : `training_data/training_cleaned/`
- **Destination** : `training_data/training_unified/`

**Résultats** :

- 367 fichiers individuels unifiés
- 1 fichier maître `all_messages_unified.json` (17,609 messages)
- Taux de conservation : 100%
- Taille : 10MB

**Format unifié** :

```json
{
	"id": "messenger_2_0",
	"platform": "messenger",
	"content": "message unifié",
	"timestamp": "2023-06-01 10:42:31",
	"date": "2023-06-01",
	"original_timestamp_ms": 1685630551534
}
```

---

## Prérequis

- Python 3.6+
- Modules standard : `json`, `os`, `re`, `pathlib`, `typing`

## Notes

- Les scripts sont configurés avec des chemins absolus pour ce projet spécifique
- Les données originales ne sont jamais modifiées
- Chaque étape génère des statistiques détaillées
- Le script de nettoyage génère automatiquement un rapport markdown
