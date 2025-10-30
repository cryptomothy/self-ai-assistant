# 🤖 Self AI - Personalized AI Chat with RAG

An advanced AI chat application that uses RAG (Retrieval Augmented Generation) technology to create a personalized conversational assistant based on your personal messages from Messenger and Google Chat.

The first thing he said to me was, "Hey asshole."
Needless to say, that either works very well or not at all.

## ✨ Features

- 🎯 **Personalized AI**: Responds in your authentic style thanks to RAG
- 🗂️ **Conversation Management**: Create, select and delete conversations
- 🔍 **Semantic Search**: Find similar messages in personal history
- 🌐 **Multilingual**: French/English support with Paraglide
- 🎨 **Modern UI**: Uses Tailwind CSS 4 and shadcn/ui
- 💾 **Database**: SQLite with Drizzle ORM
- 🔐 **Authentication**: Auth system with Lucia (not yet implemented)

## 🏗️ Technical Architecture

### Technology Stack

- **Frontend**: SvelteKit
- **Styling**: Tailwind CSS 4 + shadcn/ui components
- **Database**: SQLite + Drizzle ORM
- **AI**: Ollama (Mistral) + local RAG
- **Embeddings**: @xenova/transformers (multilingual-e5-small)
- **Authentication**: Lucia Auth
- **Internationalization**: Paraglide
- **Testing**: Vitest + Playwright

### RAG Architecture

```
Personal messages (17,609 for me)
    ↓
Local embeddings (@xenova/transformers)
    ↓
Semantic search index
    ↓
Search for similar messages
    ↓
Mistral prompt enrichment
    ↓
Personalized response in user's style
```

## 🚀 Installation and Setup

### Prerequisites

- Node.js 18+ and pnpm
- Ollama with Mistral model installed
- SQLite

### 1. Install Dependencies

```bash
# Clone the project
git clone <repository-url>
cd self-ai

# Install dependencies
pnpm install
```

### 2. Environment Configuration

```bash
# Create .env file
cp .env.example .env

# Configure environment variables
DATABASE_URL="file:./local.db"
```

### 3. Database Configuration

```bash
# Generate and apply migrations
pnpm run db:generate
pnpm run db:push

# (Optional) Open Drizzle Studio
pnpm run db:studio
```

### 4. Ollama Installation and Setup

```bash
# Install Ollama (macOS)
brew install ollama

# Start the service
ollama serve

# Install Mistral model
ollama pull mistral
```

### 5. RAG Index Generation

⚠️ **Important**: This step can take 10-30 minutes depending on your machine

```bash
# Generate embeddings index (do this once)
pnpm run init:embeddings
```

This script will:

- Load personal messages
- Generate embeddings for each message
- Create a semantic search index
- Save the index in `training_data/simple_message_index.json`

### 6. Start Development Server

```bash
# Start in development mode
pnpm dev

# Or with automatic browser opening
pnpm dev -- --open
```

The application will be available at `http://localhost:5173`

## 📁 Project Structure

```
src/
├── lib/
│   ├── components/           # Svelte components
│   │   ├── ui/              # shadcn/ui components
│   │   ├── ChatInput.svelte
│   │   ├── ChatMessage.svelte
│   │   ├── Sidebar.svelte
│   │   └── ...
│   ├── server/              # Backend services
│   │   ├── ai.ts           # AI service with Ollama
│   │   ├── embeddings.ts   # Embeddings service
│   │   ├── conversation.ts # Conversation management
│   │   ├── simple-rag.ts   # RAG system
│   │   └── db/             # DB schemas and config
│   ├── services/           # Frontend services
│   └── scripts/            # Utility scripts
├── routes/
│   ├── +page.svelte        # Main chat page
│   ├── api/                # API endpoints
│   └── ...
└── app.css                 # Global Tailwind styles

training_data/
├── training_unified/        # Unified messages (17,609)
├── simple_message_index.json # Generated RAG index
└── ...
```

## 🎛️ Configuration

### RAG Parameters

In `src/lib/server/simple-rag.ts`:

```typescript
// Number of similar messages to retrieve
topK: 5;

// Minimum similarity threshold
minSimilarity: 0.3;

// Batch size for embeddings generation
batchSize: 50;
```

### Embeddings Model

- **Model**: `Xenova/multilingual-e5-small`
- **Advantages**: Multilingual, optimized for French, compact
- **Size**: ~120MB (downloaded automatically)

## 🧪 Available Scripts

### Node.js/pnpm Scripts

```bash
# Development
pnpm dev                    # Development server
pnpm build                  # Production build
pnpm preview               # Preview build

# Database
pnpm db:generate           # Generate migrations
pnpm db:push              # Apply migrations
pnpm db:migrate           # Migrate DB
pnpm db:studio            # Open Drizzle Studio

# RAG and AI
pnpm init:embeddings      # Initialize RAG index

# Testing and quality
pnpm test                 # Unit and e2e tests
pnpm test:unit           # Unit tests only
pnpm test:e2e            # E2e tests only
pnpm lint                # Linting
pnpm format              # Code formatting
```

### 🐍 Python Data Processing Scripts

The `python_scripts/` folder contains scripts to process your personal message data from Messenger and Google Chat.

#### 1. Message Filtering (`filter_messages.py`)

Extracts only your messages from raw exported data:

```bash
python3 python_scripts/filter_messages.py
```

**Features:**

- Filters Messenger messages where `sender_name = "Your Name"`
- Filters GChat messages where `creator.name = "Your Name"`
- Automatically processes all JSON files
- Generates filtering statistics

**Typical Results:**

- Messenger messages extracted: ~5,619 messages
- GChat messages extracted: ~12,598 messages
- **Total**: ~18,217 personal messages

#### 2. Message Cleaning (`clean_messages.py`)

Cleans and optimizes filtered messages for AI training:

```bash
python3 python_scripts/clean_messages.py
```

**Applied Optimizations:**

- ✅ Remove technical metadata
- ✅ Filter system messages (join/leave, status changes)
- ✅ Fix encoding issues (Ã© → é, Ã´ → ô, etc.)
- ✅ Text normalization (multiple spaces)
- ✅ Filter empty or too short content

**Performance:**

- Size reduction: **75.7%** (14MB → 3.4MB)
- Messages preserved: **96.7%** of original messages
- Automatic detailed report generation

#### 3. Message Unification (`unify_messages.py`)

Unifies messages from both platforms into a standardized format:

```bash
python3 python_scripts/unify_messages.py
```

**Features:**

- Converts Messenger and GChat to unified format
- Normalizes timestamps and dates
- Generates unique IDs for each message
- Creates master file with all messages sorted chronologically
- Preserves original metadata for traceability

**Generated Unified Format:**

```json
{
	"id": "messenger_2_0",
	"platform": "messenger",
	"content": "unified message",
	"timestamp": "2023-06-01 10:42:31",
	"date": "2023-06-01",
	"original_timestamp_ms": 1685630551534
}
```

#### Complete Processing Pipeline

To process your data from scratch:

```bash
# 1. Filter your personal messages
python3 python_scripts/filter_messages.py

# 2. Clean and optimize messages
python3 python_scripts/clean_messages.py

# 3. Unify into standardized format
python3 python_scripts/unify_messages.py

# 4. Generate RAG index for AI
pnpm run init:embeddings
```

#### Data Structure

```
training_data/
├── training_unfiltered/     # Raw exported data
├── training_filtered/       # Filtered personal messages
├── training_cleaned/        # Cleaned and optimized messages
├── training_unified/        # Standardized unified format
│   └── all_messages_unified.json  # Master file (all messages)
└── simple_message_index.json      # Generated RAG index
```

#### Python Prerequisites

- Python 3.6+
- Standard modules: `json`, `os`, `re`, `pathlib`, `typing`, `datetime`
- No external dependencies required

## 🔧 Usage

### Chat Interface

1. **New Conversation**: Click the "+" button in the sidebar
2. **Selection**: Click on an existing conversation
3. **Deletion**: Use the context menu on a conversation
4. **Send Messages**: Type your message and press Enter

### API Endpoints

```typescript
// Send a message
POST /api/chat
{
  "conversationId": "uuid",
  "message": "Your message"
}

// Manage conversations
GET /api/conversations        # List all conversations
POST /api/conversations       # Create new conversation
DELETE /api/conversations/:id # Delete conversation
```

## 🎯 How It Works

### RAG Workflow

1. **User question**: "How are you?"
2. **Semantic search**: Find similar messages in your history
3. **Enriched context**: Inject examples into Mistral prompt
4. **Personalized response**: Mistral responds in your authentic style

### Transformation Example

**Without RAG:**

> "Hello, how can I help you today?"

**With RAG:**

> "Hey! How's it going? What can I do for you? 😊"

## 🔍 Debugging

### Useful Logs

```bash
# Check server logs
console.log in server/ files

# Check generated RAG index
ls -la training_data/simple_message_index.json
```

**Slow performance**

```typescript
// Reduce batch size in simple-rag.ts
batchSize: 25; // instead of 50
```

## 📈 Roadmap

### Planned Improvements

- [ ] **Embeddings cache**: Avoid recalculating same queries
- [ ] **Vector index**: Migration to real vector database
- [ ] **Fine-tuning**: Direct Mistral training on data
- [ ] **Temporal filtering**: Prioritize recent messages
- [ ] **Sentiment analysis**: Adapt style based on emotion
- [ ] **Export/Import**: Conversation backup
- [ ] **Search**: Search in conversation history

## 🤝 Contributing

1. Fork the project
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is under MIT license. See the `LICENSE` file for more details.

## 👨‍💻 Author

**Timothy Kotzerke**

- Personal conversational AI project
- Uses my personal messages to create an authentic assistant

---

_Created with ❤️ using SvelteKit, Tailwind CSS 4, and the power of local RAG_
