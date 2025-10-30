# 🤖 Configuration RAG - Timothy AI

Ce document explique comment configurer et utiliser le système RAG (Retrieval Augmented Generation) pour créer un AI qui parle comme Timothy.

## 🎯 Vue d'ensemble

Le système RAG utilise vos 17,609 messages personnels pour enrichir les réponses de Mistral, créant un AI qui imite votre style de conversation unique.

### 📊 Architecture

```
Messages personnels (17,609)
    ↓
Embeddings locaux (@xenova/transformers)
    ↓
Index de recherche sémantique
    ↓
Recherche de messages similaires
    ↓
Enrichissement du prompt Mistral
    ↓
Réponse personnalisée
```

## 🚀 Installation et Configuration

### 1. Prérequis

- ✅ Node.js et pnpm installés
- ✅ Ollama avec Mistral en cours d'exécution
- ✅ Données d'entraînement dans `training_data/training_unified/`

### 2. Installation des dépendances

```bash
# Déjà installé avec le projet
pnpm install
```

### 3. Génération de l'index RAG

**⚠️ Important : Cette étape peut prendre 10-30 minutes selon votre machine**

```bash
# Générer l'index des embeddings (à faire une seule fois)
pnpm run init:embeddings
```

Ce script va :

- Charger vos 17,609 messages
- Générer des embeddings pour chaque message
- Créer un index de recherche sémantique
- Sauvegarder l'index dans `training_data/message_embeddings.json`

### 4. Démarrage du serveur

```bash
# Démarrer le serveur de développement
pnpm dev
```

## 🔧 Comment ça fonctionne

### Workflow RAG

1. **Question utilisateur** : "Comment ça va ?"
2. **Recherche sémantique** : Trouve les messages similaires dans votre historique
3. **Contexte enrichi** : Injecte vos exemples dans le prompt Mistral
4. **Réponse personnalisée** : Mistral répond dans votre style

### Exemple de prompt enrichi

```
Tu es Timothy Kotzerke. Réponds dans ton style naturel et authentique.

Exemples du style de Timothy pour ce type de message :
1. "Salut! Ça va super bien, merci! Et toi comment ça se passe? 😊"
2. "Hey! Ça roule, je travaille sur un projet cool en ce moment"
3. "Salut la gang! Ça va bien ici, beau temps aujourd'hui"

Utilise ces exemples pour t'inspirer du style, mais réponds naturellement.
```

## 📁 Structure des fichiers

```
src/lib/server/
├── embeddings.ts          # Service d'embeddings locaux
├── message-index.ts       # Index et recherche des messages
├── ai.ts                  # Service Mistral avec RAG
└── scripts/
    └── init-embeddings.ts  # Script d'initialisation

training_data/
├── training_unified/       # Vos messages unifiés
│   └── all_messages_unified.json
└── message_embeddings.json # Index généré (après init)
```

## 🎛️ Configuration

### Paramètres RAG (dans `message-index.ts`)

```typescript
// Nombre de messages similaires à récupérer
topK: 5;

// Seuil de similarité minimum
minSimilarity: 0.3;

// Taille des lots pour génération d'embeddings
batchSize: 50;
```

### Modèle d'embeddings

- **Modèle** : `Xenova/multilingual-e5-small`
- **Avantages** : Multilingue, optimisé pour le français, compact
- **Taille** : ~120MB (téléchargé automatiquement)

## 🧪 Test et validation

### Test de recherche

```bash
# Le script d'initialisation inclut un test automatique
pnpm run init:embeddings
```

### Test manuel dans l'interface

1. Ouvrez l'interface chat
2. Posez une question : "Comment ça va ?"
3. Observez la réponse personnalisée
4. Comparez avec le style original de Timothy

## 🔍 Débogage

### Logs utiles

```bash
# Vérifier les logs du serveur
tail -f logs/server.log

# Vérifier les embeddings générés
ls -la training_data/message_embeddings.json
```

### Problèmes courants

**Erreur "Modèle non trouvé"**

```bash
# Le modèle se télécharge automatiquement au premier usage
# Patience lors de la première initialisation
```

**Performance lente**

```bash
# Réduire la taille des lots dans message-index.ts
batchSize: 25  # au lieu de 50
```

**Pas de résultats similaires**

```bash
# Réduire le seuil de similarité
minSimilarity: 0.2  # au lieu de 0.3
```

## 📈 Optimisations futures

### Possibles améliorations

1. **Cache des embeddings** : Éviter de recalculer les mêmes requêtes
2. **Index vectoriel** : Utiliser une vraie base vectorielle (Pinecone, Weaviate)
3. **Fine-tuning** : Entraîner directement Mistral sur vos données
4. **Filtrage temporel** : Privilégier les messages récents
5. **Analyse de sentiment** : Adapter le style selon l'émotion

### Métriques à surveiller

- **Temps de réponse** : < 2 secondes idéalement
- **Qualité des similarités** : > 0.4 pour de bons résultats
- **Utilisation mémoire** : Surveiller avec de gros index

## 🎉 Résultat attendu

Après configuration, votre AI devrait :

- ✅ Répondre dans le style de Timothy
- ✅ Utiliser des expressions familières québécoises
- ✅ Maintenir un ton décontracté et amical
- ✅ Adapter ses réponses selon le contexte
- ✅ Être cohérent avec la personnalité originale

**Exemple de transformation :**

**Avant RAG :** "Bonjour, comment puis-je vous aider aujourd'hui ?"

**Avec RAG :** "Salut! Ça va bien? Qu'est-ce que je peux faire pour toi? 😊"

---

_Le système RAG est maintenant configuré et prêt à créer des conversations authentiques dans le style de Timothy !_ 🚀
