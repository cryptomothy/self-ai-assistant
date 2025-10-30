import { json } from '@sveltejs/kit';
import { ollamaService, createSimplePersonalizedPrompt, type AIMessage } from '$lib/server/ai';
import { ConversationService } from '$lib/server/conversation';
import { simpleRAGService } from '$lib/server/simple-rag';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const { message, conversationId } = await request.json();

		if (!message || typeof message !== 'string') {
			return json({ error: 'Message requis' }, { status: 400 });
		}

		if (!conversationId || typeof conversationId !== 'string') {
			return json({ error: 'ID de conversation requis' }, { status: 400 });
		}

		// Vérifier si Ollama est disponible
		const isAvailable = await ollamaService.isAvailable();
		if (!isAvailable) {
			return json(
				{ error: "Service IA indisponible. Assurez-vous qu'Ollama est démarré." },
				{ status: 503 }
			);
		}

		// Vérifier que la conversation existe
		const conversation = await ConversationService.getConversationWithMessages(conversationId);
		if (!conversation) {
			return json({ error: 'Conversation non trouvée' }, { status: 404 });
		}

		// Ajouter le message utilisateur à la base de données
		const userMessage = await ConversationService.addMessage(conversationId, 'user', message);

		// Mettre à jour le titre si c'est le premier message
		if (conversation.messages.length === 0) {
			const title = ConversationService.generateTitle(message);
			await ConversationService.updateConversationTitle(conversationId, title);
		}

		// Récupérer l'historique de conversation pour l'IA
		const conversationHistory = await ConversationService.getConversationHistory(
			conversationId,
			10
		);

		// Utiliser le système RAG pour trouver des messages similaires
		console.log('🔍 Recherche de messages similaires pour:', message);
		const similarMessages = await simpleRAGService.findSimilarMessages(message, 5);
		console.log(`📝 ${similarMessages.length} messages similaires trouvés`);

		// Construire le prompt avec RAG
		let systemPrompt = `Tu es Timothy Kotzerke. Réponds dans ton style naturel et authentique basé sur tes vrais messages.

Caractéristiques de ton style observées dans tes messages :
- Décontracté et amical, français naturel du Québec
- Ton direct mais bienveillant
- Réponds de manière concise et naturelle

Voici des exemples de tes vrais messages pour t'inspirer du style :`;

		// Ajouter les messages similaires comme exemples
		if (similarMessages.length > 0) {
			systemPrompt += '\n\nExemples de tes messages :';
			similarMessages.forEach((msg, index) => {
				systemPrompt += `\n${index + 1}. "${msg.content}"`;
			});
		}

		systemPrompt += '\n\nRéponds maintenant dans ce même style naturel et authentique.';

		// Construire les messages pour l'IA
		let messages: AIMessage[] = [
			{
				role: 'system',
				content: systemPrompt
			}
		];

		// Ajouter l'historique de conversation (limité aux 6 derniers messages pour laisser de la place au RAG)
		if (conversationHistory.length > 1) {
			const recentHistory = conversationHistory.slice(-6);
			messages.push(...recentHistory);
		}

		// Ajouter le message utilisateur
		messages.push({
			role: 'user',
			content: message
		});

		// Générer la réponse
		const response = await ollamaService.generateResponse(messages, {
			temperature: 0.8, // Un peu plus créatif pour imiter un style personnel
			maxTokens: 1000
		});

		if (response.error) {
			return json({ error: response.error }, { status: 500 });
		}

		// Sauvegarder la réponse de l'IA dans la base de données
		const aiMessage = await ConversationService.addMessage(
			conversationId,
			'assistant',
			response.content
		);

		return json({
			response: response.content,
			model: 'mistral',
			messageId: aiMessage.id,
			userMessageId: userMessage.id
		});
	} catch (error) {
		console.error('Erreur API chat:', error);
		return json({ error: 'Erreur interne du serveur' }, { status: 500 });
	}
};

// Route pour le streaming (optionnel, pour plus tard)
export const GET: RequestHandler = async ({ url }) => {
	const message = url.searchParams.get('message');

	if (!message) {
		return json({ error: 'Message requis' }, { status: 400 });
	}

	// Vérifier si Ollama est disponible
	const isAvailable = await ollamaService.isAvailable();
	if (!isAvailable) {
		return json({ error: 'Service IA indisponible' }, { status: 503 });
	}

	const messages = createSimplePersonalizedPrompt(message);

	// Créer un ReadableStream pour le streaming
	const stream = new ReadableStream({
		async start(controller) {
			try {
				for await (const chunk of ollamaService.generateStreamResponse(messages)) {
					const data = `data: ${JSON.stringify({ content: chunk })}\n\n`;
					controller.enqueue(new TextEncoder().encode(data));
				}
				controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
				controller.close();
			} catch (error) {
				controller.error(error);
			}
		}
	});

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache',
			Connection: 'keep-alive'
		}
	});
};
