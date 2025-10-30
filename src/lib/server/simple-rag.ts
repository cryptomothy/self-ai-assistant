/**
 * Service RAG simplifié qui fonctionne sans embeddings
 * Utilise une recherche par mots-clés en attendant que les embeddings fonctionnent
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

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

class SimpleRAGService {
	private messages: UnifiedMessage[] = [];
	private isLoaded = false;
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
			console.log('📚 Chargement des messages pour RAG simple...');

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

			console.log(`✅ ${this.messages.length} messages chargés pour RAG simple`);
			this.isLoaded = true;
		} catch (error) {
			console.error('❌ Erreur lors du chargement des messages:', error);
			throw error;
		}
	}

	/**
	 * Recherche simple par mots-clés et similarité textuelle
	 */
	async findSimilarMessages(
		query: string,
		topK: number = 5,
		minSimilarity: number = 0.1
	): Promise<UnifiedMessage[]> {
		const results = await this.searchSimilarMessages(query, topK, minSimilarity);
		return results.map(result => result.message);
	}

	/**
	 * Recherche simple par mots-clés et similarité textuelle (version détaillée)
	 */
	async searchSimilarMessages(
		query: string,
		topK: number = 5,
		minSimilarity: number = 0.1
	): Promise<MessageSearchResult[]> {
		if (!this.isLoaded) {
			await this.loadMessages();
		}

		const queryWords = this.extractKeywords(query.toLowerCase());
		const results: Array<{ message: UnifiedMessage; score: number }> = [];

		// Calculer un score de similarité simple pour chaque message
		for (const message of this.messages) {
			const score = this.calculateSimpleScore(queryWords, message.content.toLowerCase());
			
			if (score >= minSimilarity) {
				results.push({ message, score });
			}
		}

		// Trier par score et prendre les meilleurs
		results.sort((a, b) => b.score - a.score);
		const topResults = results.slice(0, topK);

		// Convertir en format attendu
		return topResults.map(result => ({
			message: result.message,
			similarity: result.score,
			context: this.generateContext(result.message)
		}));
	}

	/**
	 * Extrait les mots-clés d'une requête
	 */
	private extractKeywords(text: string): string[] {
		// Mots vides français et anglais à ignorer
		const stopWords = new Set([
			'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'et', 'ou', 'est', 'ce', 'que', 'qui',
			'avec', 'pour', 'dans', 'sur', 'par', 'sans', 'sous', 'comme', 'mais', 'si', 'ne', 'pas',
			'the', 'a', 'an', 'and', 'or', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has',
			'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'cant',
			'comment', 'ça', 'va', 'how', 'what', 'where', 'when', 'why', 'who'
		]);

		return text
			.replace(/[^\w\s]/g, ' ') // Remplacer la ponctuation par des espaces
			.split(/\s+/)
			.filter(word => word.length > 2 && !stopWords.has(word))
			.slice(0, 10); // Limiter à 10 mots-clés max
	}

	/**
	 * Calcule un score de similarité simple basé sur les mots communs
	 */
	private calculateSimpleScore(queryWords: string[], messageText: string): number {
		if (queryWords.length === 0) return 0;

		const messageWords = this.extractKeywords(messageText);
		let matches = 0;
		let totalWeight = 0;

		for (const queryWord of queryWords) {
			for (const messageWord of messageWords) {
				// Correspondance exacte
				if (messageWord === queryWord) {
					matches += 1;
					totalWeight += 1;
				}
				// Correspondance partielle (contient)
				else if (messageWord.includes(queryWord) || queryWord.includes(messageWord)) {
					matches += 0.5;
					totalWeight += 0.5;
				}
			}
		}

		// Bonus pour les messages courts (plus précis)
		const lengthBonus = messageText.length < 100 ? 0.1 : 0;
		
		// Score normalisé
		const baseScore = matches / Math.max(queryWords.length, 1);
		return Math.min(baseScore + lengthBonus, 1);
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
	getStats(): { totalMessages: number; isReady: boolean } {
		return {
			totalMessages: this.messages.length,
			isReady: this.isLoaded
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
export const simpleRAGService = new SimpleRAGService();
