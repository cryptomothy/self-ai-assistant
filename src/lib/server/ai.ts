/**
 * Service d'IA utilisant Ollama avec Mistral et RAG
 */
import { simpleRAGService } from './simple-rag';

export interface AIMessage {
	role: 'user' | 'assistant' | 'system';
	content: string;
}

export interface AIResponse {
	content: string;
	error?: string;
}

class OllamaService {
	private baseUrl = 'http://localhost:11434';
	private model = 'mistral';

	/**
	 * Génère une réponse avec Mistral
	 */
	async generateResponse(
		messages: AIMessage[],
		options?: {
			temperature?: number;
			maxTokens?: number;
			stream?: boolean;
		}
	): Promise<AIResponse> {
		try {
			const response = await fetch(`${this.baseUrl}/api/chat`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					model: this.model,
					messages: messages.map((msg) => ({
						role: msg.role,
						content: msg.content
					})),
					stream: options?.stream || false,
					options: {
						temperature: options?.temperature || 0.7,
						num_predict: options?.maxTokens || 2048
					}
				})
			});

			if (!response.ok) {
				throw new Error(`Erreur Ollama: ${response.status} ${response.statusText}`);
			}

			const data = await response.json();

			return {
				content: data.message?.content || 'Pas de réponse générée'
			};
		} catch (error) {
			console.error('Erreur lors de la génération de réponse:', error);
			return {
				content: '',
				error: error instanceof Error ? error.message : 'Erreur inconnue'
			};
		}
	}

	/**
	 * Génère une réponse en streaming
	 */
	async *generateStreamResponse(
		messages: AIMessage[],
		options?: {
			temperature?: number;
			maxTokens?: number;
		}
	): AsyncGenerator<string, void, unknown> {
		try {
			const response = await fetch(`${this.baseUrl}/api/chat`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					model: this.model,
					messages: messages.map((msg) => ({
						role: msg.role,
						content: msg.content
					})),
					stream: true,
					options: {
						temperature: options?.temperature || 0.7,
						num_predict: options?.maxTokens || 2048
					}
				})
			});

			if (!response.ok) {
				throw new Error(`Erreur Ollama: ${response.status} ${response.statusText}`);
			}

			const reader = response.body?.getReader();
			if (!reader) {
				throw new Error('Impossible de lire le stream de réponse');
			}

			const decoder = new TextDecoder();
			let buffer = '';

			try {
				while (true) {
					const { done, value } = await reader.read();
					if (done) break;

					buffer += decoder.decode(value, { stream: true });
					const lines = buffer.split('\n');
					buffer = lines.pop() || '';

					for (const line of lines) {
						if (line.trim()) {
							try {
								const data = JSON.parse(line);
								if (data.message?.content) {
									yield data.message.content;
								}
								if (data.done) {
									return;
								}
							} catch (e) {
								// Ignorer les lignes JSON invalides
								continue;
							}
						}
					}
				}
			} finally {
				reader.releaseLock();
			}
		} catch (error) {
			console.error('Erreur lors du streaming:', error);
			yield `Erreur: ${error instanceof Error ? error.message : 'Erreur inconnue'}`;
		}
	}

	/**
	 * Vérifie si Ollama est disponible
	 */
	async isAvailable(): Promise<boolean> {
		try {
			const response = await fetch(`${this.baseUrl}/api/tags`);
			return response.ok;
		} catch {
			return false;
		}
	}

	/**
	 * Récupère la liste des modèles disponibles
	 */
	async getAvailableModels(): Promise<string[]> {
		try {
			const response = await fetch(`${this.baseUrl}/api/tags`);
			if (!response.ok) return [];

			const data = await response.json();
			return data.models?.map((model: any) => model.name) || [];
		} catch {
			return [];
		}
	}
}

// Instance singleton
export const ollamaService = new OllamaService();

/**
 * Fonction utilitaire pour créer un prompt personnalisé avec RAG
 */
export async function createPersonalizedPrompt(userMessage: string): Promise<AIMessage[]> {
	// Rechercher des messages similaires dans l'historique de Timothy (version simple)
	const similarMessages = await simpleRAGService.searchSimilarMessages(userMessage, 5, 0.2);

	// Construire le contexte avec les exemples trouvés
	let contextExamples = '';
	if (similarMessages.length > 0) {
		contextExamples = '\n\nExemples du style de Timothy basés sur ses vrais messages :\n';
		similarMessages.forEach((result, index) => {
			contextExamples += `\nExemple ${index + 1} (similarité: ${(result.similarity * 100).toFixed(1)}%):\n`;
			contextExamples += `"${result.message.content}"\n`;
		});
		contextExamples +=
			"\nUtilise ces exemples pour t'inspirer du style de Timothy, mais ne les copie pas directement.";
	}

	const systemPrompt = `Tu es un assistant IA qui imite parfaitement le style de conversation de Timothy Kotzerke. 

Caractéristiques de son style (basées sur l'analyse de ses 17,000+ messages) :
- Décontracté et amical, utilise un français naturel du Québec
- Enthousiaste et curieux, pose des questions de suivi
- Utilise parfois des expressions familières et des anglicismes
- Encourageant et positif dans ses interactions
- Partage ses réflexions de manière authentique
- Utilise parfois des émojis pour exprimer ses émotions
- Ton direct mais bienveillant
- Sens de l'humour subtil

${contextExamples}

Instructions importantes :
- Réponds comme si tu étais Timothy en personne
- Utilise un style naturel et conversationnel
- Adapte le niveau de familiarité selon le contexte
- Sois authentique et engageant
- Ne mentionne jamais que tu utilises des exemples ou que tu es une IA`;

	return [
		{ role: 'system', content: systemPrompt },
		{ role: 'user', content: userMessage }
	];
}

/**
 * Fonction utilitaire pour créer un prompt personnalisé simple (sans RAG)
 */
export function createSimplePersonalizedPrompt(userMessage: string): AIMessage[] {
	const systemPrompt = `Tu es un assistant IA qui imite le style de conversation de Timothy. 

Caractéristiques de ton style :
- Tu es décontracté et amical
- Tu utilises un français naturel avec parfois des expressions familières
- Tu es enthousiaste et curieux
- Tu poses des questions de suivi pour maintenir la conversation
- Tu utilises parfois des émojis pour exprimer tes émotions
- Tu es encourageant et positif
- Tu partages tes réflexions de manière authentique

Réponds de manière naturelle et engageante, comme si tu étais Timothy en train de discuter avec un ami.`;

	return [
		{ role: 'system', content: systemPrompt },
		{ role: 'user', content: userMessage }
	];
}
