import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { embeddingsService, type MessageEmbedding } from './embeddings';

export interface UnifiedMessage {
	id: string;
	platform: string;
	content: string;
	timestamp: string;
	date: string;
	original_timestamp_ms?: number;
	original_date?: string;
}

export interface MessageSearchResult {
	message: UnifiedMessage;
	similarity: number;
	context?: string;
}

class MessageIndexService {
	private messages: UnifiedMessage[] = [];
	private messageEmbeddings: MessageEmbedding[] = [];
	private isLoaded = false;
	private readonly indexPath = join(process.cwd(), 'training_data', 'message_embeddings.json');
	private readonly dataPath = join(
		process.cwd(),
		'training_data',
		'training_unified',
		'all_messages_unified.json'
	);

	/**
	 * Charge tous les messages depuis le fichier unifié
	 */
	async loadMessages(): Promise<void> {
		if (this.isLoaded) return;

		try {
			console.log('📚 Chargement des messages unifiés...');

			if (!existsSync(this.dataPath)) {
				throw new Error(`Fichier de données non trouvé: ${this.dataPath}`);
			}

			const data = JSON.parse(readFileSync(this.dataPath, 'utf-8'));
			this.messages = data.messages || [];

			// Filtrer les messages vides ou trop courts
			this.messages = this.messages.filter(
				(msg) =>
					msg.content &&
					msg.content.trim().length > 3 &&
					!msg.content.includes('has joined the channel') &&
					!msg.content.includes('has left the channel')
			);

			console.log(`✅ ${this.messages.length} messages chargés et filtrés`);
			this.isLoaded = true;
		} catch (error) {
			console.error('❌ Erreur lors du chargement des messages:', error);
			throw error;
		}
	}

	/**
	 * Charge ou génère l'index des embeddings
	 */
	async loadOrCreateIndex(): Promise<void> {
		await this.loadMessages();

		// Vérifier si l'index existe déjà
		if (existsSync(this.indexPath)) {
			try {
				console.log("📂 Chargement de l'index existant...");
				const indexData = JSON.parse(readFileSync(this.indexPath, 'utf-8'));
				this.messageEmbeddings = indexData.embeddings || [];

				// Vérifier que l'index correspond aux messages actuels
				if (this.messageEmbeddings.length === this.messages.length) {
					console.log(`✅ Index chargé: ${this.messageEmbeddings.length} embeddings`);
					return;
				} else {
					console.log("⚠️ L'index ne correspond pas aux messages, régénération...");
				}
			} catch (error) {
				console.log("⚠️ Erreur lors du chargement de l'index, régénération...");
			}
		}

		// Générer l'index
		await this.generateIndex();
	}

	/**
	 * Génère l'index complet des embeddings
	 */
	private async generateIndex(): Promise<void> {
		console.log("🔄 Génération de l'index des embeddings...");
		console.log(`📊 ${this.messages.length} messages à traiter`);

		// Initialiser le service d'embeddings
		await embeddingsService.initialize();

		this.messageEmbeddings = [];
		const batchSize = 50; // Traiter par petits lots pour éviter les problèmes de mémoire

		for (let i = 0; i < this.messages.length; i += batchSize) {
			const batch = this.messages.slice(i, i + batchSize);
			const texts = batch.map((msg) => msg.content);

			console.log(
				`📦 Traitement du lot ${Math.floor(i / batchSize) + 1}/${Math.ceil(this.messages.length / batchSize)}`
			);

			const embeddings = await embeddingsService.generateBatchEmbeddings(texts);

			for (let j = 0; j < batch.length; j++) {
				const msg = batch[j];
				const embeddingResult = embeddings[j];

				if (!embeddingResult.error && embeddingResult.embedding.length > 0) {
					this.messageEmbeddings.push({
						id: msg.id,
						content: msg.content,
						embedding: embeddingResult.embedding,
						platform: msg.platform,
						timestamp: msg.timestamp,
						date: msg.date
					});
				}
			}

			// Sauvegarder périodiquement
			if ((i + batchSize) % 500 === 0) {
				await this.saveIndex();
				console.log(`💾 Sauvegarde intermédiaire: ${this.messageEmbeddings.length} embeddings`);
			}
		}

		await this.saveIndex();
		console.log(`✅ Index généré avec succès: ${this.messageEmbeddings.length} embeddings`);
	}

	/**
	 * Sauvegarde l'index sur disque
	 */
	private async saveIndex(): Promise<void> {
		try {
			const indexData = {
				generated_at: new Date().toISOString(),
				total_embeddings: this.messageEmbeddings.length,
				embeddings: this.messageEmbeddings
			};

			writeFileSync(this.indexPath, JSON.stringify(indexData, null, 2));
		} catch (error) {
			console.error("❌ Erreur lors de la sauvegarde de l'index:", error);
		}
	}

	/**
	 * Recherche les messages les plus similaires à une requête
	 */
	async searchSimilarMessages(
		query: string,
		topK: number = 5,
		minSimilarity: number = 0.3
	): Promise<MessageSearchResult[]> {
		if (!this.isLoaded || this.messageEmbeddings.length === 0) {
			await this.loadOrCreateIndex();
		}

		// Générer l'embedding de la requête
		const queryResult = await embeddingsService.generateEmbedding(query);

		if (queryResult.error || queryResult.embedding.length === 0) {
			console.error('Erreur génération embedding requête:', queryResult.error);
			return [];
		}

		// Trouver les messages similaires
		const similarMessages = embeddingsService.findSimilarMessages(
			queryResult.embedding,
			this.messageEmbeddings,
			topK,
			minSimilarity
		);

		// Convertir en résultats avec contexte
		return similarMessages.map((similar) => {
			const originalMessage = this.messages.find((msg) => msg.id === similar.id);
			return {
				message: originalMessage!,
				similarity: similar.similarity,
				context: this.generateContext(originalMessage!)
			};
		});
	}

	/**
	 * Génère un contexte pour un message (messages avant/après)
	 */
	private generateContext(message: UnifiedMessage): string {
		const messageIndex = this.messages.findIndex((msg) => msg.id === message.id);
		if (messageIndex === -1) return '';

		const contextMessages: string[] = [];

		// Messages précédents (max 2)
		for (let i = Math.max(0, messageIndex - 2); i < messageIndex; i++) {
			const msg = this.messages[i];
			contextMessages.push(`[${msg.date}] ${msg.content}`);
		}

		// Message actuel
		contextMessages.push(`[${message.date}] **${message.content}**`);

		// Messages suivants (max 2)
		for (let i = messageIndex + 1; i < Math.min(this.messages.length, messageIndex + 3); i++) {
			const msg = this.messages[i];
			contextMessages.push(`[${msg.date}] ${msg.content}`);
		}

		return contextMessages.join('\n');
	}

	/**
	 * Obtient des statistiques sur l'index
	 */
	getStats(): { totalMessages: number; totalEmbeddings: number; isReady: boolean } {
		return {
			totalMessages: this.messages.length,
			totalEmbeddings: this.messageEmbeddings.length,
			isReady: this.isLoaded && this.messageEmbeddings.length > 0
		};
	}

	/**
	 * Obtient un échantillon de messages pour tester le style
	 */
	getSampleMessages(count: number = 10): UnifiedMessage[] {
		if (!this.isLoaded) return [];

		// Prendre des messages aléatoirement répartis
		const step = Math.floor(this.messages.length / count);
		const samples: UnifiedMessage[] = [];

		for (let i = 0; i < count && i * step < this.messages.length; i++) {
			samples.push(this.messages[i * step]);
		}

		return samples;
	}
}

// Instance singleton
export const messageIndexService = new MessageIndexService();
