# 🤖 Self AI - Chat IA Personnalisé avec RAG

Une application de chat IA avancée qui utilise la technologie RAG (Retrieval Augmented Generation) pour créer un assistant conversationnel personnalisé basé sur vos messages personnels Messenger et Google Chat.

La première chose qu'il m'a dit: "Salut trou du cul".
Il va sans dire que ça fonctionne soit très bien, soit pas du tout.

## ✨ Fonctionnalités

- 🎯 **IA Personnalisée** : Répond dans le style authentique de Self grâce au RAG
- 🗂️ **Gestion des Conversations** : Création, sélection et suppression de conversations
- 🔍 **Recherche Sémantique** : Trouve les messages similaires dans l'historique personnel
- 🌐 **Multilingue** : Support français/anglais avec Paraglide
- 🎨 **UI Moderne** : Utilise Tailwind CSS 4 et shadcn/ui
- 💾 **Base de Données** : SQLite avec Drizzle ORM
- 🔐 **Authentification** : Système d'auth avec Lucia (pas encore implémenté)

## 🏗️ Architecture Technique

### Stack Technologique

- **Frontend** : SvelteKit
- **Styling** : Tailwind CSS 4 + shadcn/ui components
- **Base de Données** : SQLite + Drizzle ORM
- **IA** : Ollama (Mistral) + RAG local
- **Embeddings** : @xenova/transformers (multilingual-e5-small)
- **Authentification** : Lucia Auth
- **Internationalisation** : Paraglide
- **Tests** : Vitest + Playwright

### Architecture RAG

```
Messages personnels (17,609 pour moi)
    ↓
Embeddings locaux (@xenova/transformers)
    ↓
Index de recherche sémantique
    ↓
Recherche de messages similaires
    ↓
Enrichissement du prompt Mistral
    ↓
Réponse personnalisée dans le style de l'utilisateur
```

## 🚀 Installation et Configuration

### Prérequis

- Node.js 18+ et pnpm
- Ollama avec le modèle Mistral installé
- SQLite

### 1. Installation des dépendances

```bash
# Cloner le projet
git clone <repository-url>
cd self-ai

# Installer les dépendances
pnpm install
```

### 2. Configuration de l'environnement

```bash
# Créer le fichier .env
cp .env.example .env

# Configurer les variables d'environnement
DATABASE_URL="file:./local.db"
```

### 3. Configuration de la base de données

```bash
# Générer et appliquer les migrations
pnpm run db:generate
pnpm run db:push

# (Optionnel) Ouvrir Drizzle Studio
pnpm run db:studio
```

### 4. Installation et démarrage d'Ollama

```bash
# Installer Ollama (macOS)
brew install ollama

# Démarrer le service
ollama serve

# Installer le modèle Mistral
ollama pull mistral
```

### 5. Génération de l'index RAG

⚠️ **Important** : Cette étape peut prendre 10-30 minutes selon votre machine

```bash
# Générer l'index des embeddings (à faire une seule fois)
pnpm run init:embeddings
```

Ce script va :

- Charger les messages personnels
- Générer des embeddings pour chaque message
- Créer un index de recherche sémantique
- Sauvegarder l'index dans `training_data/simple_message_index.json`

### 6. Démarrage du serveur de développement

```bash
# Démarrer en mode développement
pnpm dev

# Ou avec ouverture automatique du navigateur
pnpm dev -- --open
```

L'application sera disponible sur `http://localhost:5173`

## 📁 Structure du Projet

```
src/
├── lib/
│   ├── components/           # Composants Svelte
│   │   ├── ui/              # Composants shadcn/ui
│   │   ├── ChatInput.svelte
│   │   ├── ChatMessage.svelte
│   │   ├── Sidebar.svelte
│   │   └── ...
│   ├── server/              # Services backend
│   │   ├── ai.ts           # Service IA avec Ollama
│   │   ├── embeddings.ts   # Service d'embeddings
│   │   ├── conversation.ts # Gestion des conversations
│   │   ├── simple-rag.ts   # Système RAG
│   │   └── db/             # Schémas et config DB
│   ├── services/           # Services frontend
│   └── scripts/            # Scripts utilitaires
├── routes/
│   ├── +page.svelte        # Page principale du chat
│   ├── api/                # API endpoints
│   └── ...
└── app.css                 # Styles globaux Tailwind

training_data/
├── training_unified/        # Messages unifiés (17,609)
├── simple_message_index.json # Index RAG généré
└── ...
```

## 🎛️ Configuration

### Paramètres RAG

Dans `src/lib/server/simple-rag.ts` :

```typescript
// Nombre de messages similaires à récupérer
topK: 5;

// Seuil de similarité minimum
minSimilarity: 0.3;

// Taille des lots pour génération d'embeddings
batchSize: 50;
```

### Modèle d'Embeddings

- **Modèle** : `Xenova/multilingual-e5-small`
- **Avantages** : Multilingue, optimisé pour le français, compact
- **Taille** : ~120MB (téléchargé automatiquement)

## 🧪 Scripts Disponibles

### Scripts Node.js/pnpm

```bash
# Développement
pnpm dev                    # Serveur de développement
pnpm build                  # Build de production
pnpm preview               # Prévisualisation du build

# Base de données
pnpm db:generate           # Générer les migrations
pnpm db:push              # Appliquer les migrations
pnpm db:migrate           # Migrer la DB
pnpm db:studio            # Ouvrir Drizzle Studio

# RAG et IA
pnpm init:embeddings      # Initialiser l'index RAG

# Tests et qualité
pnpm test                 # Tests unitaires et e2e
pnpm test:unit           # Tests unitaires uniquement
pnpm test:e2e            # Tests e2e uniquement
pnpm lint                # Linting
pnpm format              # Formatage du code
```

### 🐍 Scripts Python de Traitement des Données

Le dossier `python_scripts/` contient des scripts pour traiter vos données de messages personnels depuis Messenger et Google Chat.

#### 1. Filtrage des Messages (`filter_messages.py`)

Extrait uniquement vos messages depuis les données brutes exportées :

```bash
python3 python_scripts/filter_messages.py
```

**Fonctionnalités :**

- Filtre les messages Messenger où `sender_name = "Votre Nom"`
- Filtre les messages GChat où `creator.name = "Votre Nom"`
- Traite automatiquement tous les fichiers JSON
- Génère des statistiques de filtrage

**Résultats typiques :**

- Messages Messenger extraits : ~5,619 messages
- Messages GChat extraits : ~12,598 messages
- **Total** : ~18,217 messages personnels

#### 2. Nettoyage des Messages (`clean_messages.py`)

Nettoie et optimise les messages filtrés pour l'entraînement IA :

```bash
python3 python_scripts/clean_messages.py
```

**Optimisations appliquées :**

- ✅ Suppression des métadonnées techniques
- ✅ Filtrage des messages système (join/leave, statuts)
- ✅ Correction d'encodage (Ã© → é, Ã´ → ô, etc.)
- ✅ Normalisation du texte (espaces multiples)
- ✅ Filtrage du contenu vide ou trop court

**Performance :**

- Réduction de taille : **75.7%** (14MB → 3.4MB)
- Messages conservés : **96.7%** des messages originaux
- Génération automatique d'un rapport détaillé

#### 3. Unification des Messages (`unify_messages.py`)

Unifie les messages des deux plateformes dans un format standardisé :

```bash
python3 python_scripts/unify_messages.py
```

**Fonctionnalités :**

- Convertit Messenger et GChat vers un format unifié
- Normalise les timestamps et dates
- Génère des IDs uniques pour chaque message
- Crée un fichier maître avec tous les messages triés chronologiquement
- Préserve les métadonnées originales pour traçabilité

**Format unifié généré :**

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

#### Pipeline de Traitement Complet

Pour traiter vos données depuis zéro :

```bash
# 1. Filtrer vos messages personnels
python3 python_scripts/filter_messages.py

# 2. Nettoyer et optimiser les messages
python3 python_scripts/clean_messages.py

# 3. Unifier dans un format standardisé
python3 python_scripts/unify_messages.py

# 4. Générer l'index RAG pour l'IA
pnpm run init:embeddings
```

#### Structure des Données

```
training_data/
├── training_unfiltered/     # Données brutes exportées
├── training_filtered/       # Messages personnels filtrés
├── training_cleaned/        # Messages nettoyés et optimisés
├── training_unified/        # Format unifié standardisé
│   └── all_messages_unified.json  # Fichier maître (tout les messages)
└── simple_message_index.json      # Index RAG généré
```

#### Prérequis Python

- Python 3.6+
- Modules standard : `json`, `os`, `re`, `pathlib`, `typing`, `datetime`
- Aucune dépendance externe requise

## 🔧 Utilisation

### Interface Chat

1. **Nouvelle Conversation** : Cliquez sur le bouton "+" dans la sidebar
2. **Sélection** : Cliquez sur une conversation existante
3. **Suppression** : Utilisez le menu contextuel sur une conversation
4. **Envoi de Messages** : Tapez votre message et appuyez sur Entrée

### API Endpoints

```typescript
// Envoyer un message
POST /api/chat
{
  "conversationId": "uuid",
  "message": "Votre message"
}

// Gérer les conversations
GET /api/conversations        # Lister toutes les conversations
POST /api/conversations       # Créer une nouvelle conversation
DELETE /api/conversations/:id # Supprimer une conversation
```

## 🎯 Comment ça Fonctionne

### Workflow RAG

1. **Question utilisateur** : "Comment ça va ?"
2. **Recherche sémantique** : Trouve les messages similaires dans l'historique de Timothy
3. **Contexte enrichi** : Injecte les exemples dans le prompt Mistral
4. **Réponse personnalisée** : Mistral répond dans le style authentique de Timothy

### Exemple de Transformation

**Sans RAG :**

> "Bonjour, comment puis-je vous aider aujourd'hui ?"

**Avec RAG :**

> "Salut! Ça va bien? Qu'est-ce que je peux faire pour toi? 😊"

## 🔍 Débogage

### Logs Utiles

```bash
# Vérifier les logs du serveur
console.log dans les fichiers server/

# Vérifier l'index RAG généré
ls -la training_data/simple_message_index.json
```

**Performance lente**

```typescript
// Réduire la taille des lots dans simple-rag.ts
batchSize: 25; // au lieu de 50
```

## 📈 Roadmap

### Améliorations Prévues

- [ ] **Cache des embeddings** : Éviter de recalculer les mêmes requêtes
- [ ] **Index vectoriel** : Migration vers une vraie base vectorielle
- [ ] **Fine-tuning** : Entraînement direct de Mistral sur les données
- [ ] **Filtrage temporel** : Privilégier les messages récents
- [ ] **Analyse de sentiment** : Adapter le style selon l'émotion
- [ ] **Export/Import** : Sauvegarde des conversations
- [ ] **Recherche** : Recherche dans l'historique des conversations

## 👨‍💻 Auteur

**Timothy Kotzerke**

- Projet personnel d'IA conversationnelle
- Utilise mes messages personnels pour créer un assistant authentique

---

\_Créé avec ❤️
