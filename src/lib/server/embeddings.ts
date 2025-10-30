import { pipeline, env } from '@xenova/transformers';

// Configuration pour utiliser les modèles locaux
env.allowLocalModels = false;
env.allowRemoteModels = true;
env.useBrowserCache = false;
env.backends.onnx.wasm.numThreads = 1; // Limiter les threads pour éviter les problèmes

export interface EmbeddingResult {
	embedding: number[];
	error?: string;
}

export interface MessageEmbedding {
	id: string;
	content: string;
	embedding: number[];
	platform: string;
	timestamp: string;
	date: string;
}

class EmbeddingsService {
	private pipeline: any = null;
	private isInitialized = false;

	/**
	 * Initialise le pipeline d'embeddings
	 */
	async initialize(): Promise<void> {
		if (this.isInitialized) return;

		try {
			console.log("🔄 Initialisation du service d'embeddings...");

			// Utiliser un modèle multilingue optimisé pour le français
			this.pipeline = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', {
				quantized: true, // Optimisation pour la performance
				progress_callback: (progress: any) => {
					if (progress.status === 'downloading') {
						console.log(
							`📥 Téléchargement: ${progress.name} - ${Math.round(progress.progress || 0)}%`
						);
					}
				}
			});

			this.isInitialized = true;
			console.log("✅ Service d'embeddings initialisé avec succès");
		} catch (error) {
			console.error("❌ Erreur lors de l'initialisation des embeddings:", error);
			throw error;
		}
	}

	/**
	 * Génère un embedding pour un texte donné
	 */
	async generateEmbedding(text: string): Promise<EmbeddingResult> {
		try {
			if (!this.isInitialized) {
				await this.initialize();
			}

			if (!text || text.trim().length === 0) {
				return { embedding: [], error: 'Texte vide' };
			}

			// Préfixer pour améliorer la qualité (spécifique à e5)
			const prefixedText = `query: ${text.trim()}`;

			const result = await this.pipeline(prefixedText, {
				pooling: 'mean',
				normalize: true
			});

			// Convertir le tensor en array de nombres
			const embedding = Array.from(result.data) as number[];

			return { embedding };
		} catch (error) {
			console.error('Erreur génération embedding:', error);
			return {
				embedding: [],
				error: error instanceof Error ? error.message : 'Erreur inconnue'
			};
		}
	}

	/**
	 * Génère des embeddings pour plusieurs textes
	 */
	async generateBatchEmbeddings(texts: string[]): Promise<EmbeddingResult[]> {
		const results: EmbeddingResult[] = [];

		for (let i = 0; i < texts.length; i++) {
			const result = await this.generateEmbedding(texts[i]);
			results.push(result);

			// Log de progression
			if ((i + 1) % 100 === 0) {
				console.log(`📊 Progression embeddings: ${i + 1}/${texts.length}`);
			}
		}

		return results;
	}

	/**
	 * Calcule la similarité cosinus entre deux embeddings
	 */
	cosineSimilarity(a: number[], b: number[]): number {
		if (a.length !== b.length) return 0;

		let dotProduct = 0;
		let normA = 0;
		let normB = 0;

		for (let i = 0; i < a.length; i++) {
			dotProduct += a[i] * b[i];
			normA += a[i] * a[i];
			normB += b[i] * b[i];
		}

		const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
		return magnitude === 0 ? 0 : dotProduct / magnitude;
	}

	/**
	 * Trouve les messages les plus similaires
	 */
	findSimilarMessages(
		queryEmbedding: number[],
		messageEmbeddings: MessageEmbedding[],
		topK: number = 5,
		minSimilarity: number = 0.3
	): Array<MessageEmbedding & { similarity: number }> {
		const similarities = messageEmbeddings
			.map((msg) => ({
				...msg,
				similarity: this.cosineSimilarity(queryEmbedding, msg.embedding)
			}))
			.filter((msg) => msg.similarity >= minSimilarity)
			.sort((a, b) => b.similarity - a.similarity)
			.slice(0, topK);

		return similarities;
	}

	/**
	 * Vérifie si le service est prêt
	 */
	isReady(): boolean {
		return this.isInitialized && this.pipeline !== null;
	}
}

// Instance singleton
export const embeddingsService = new EmbeddingsService();
