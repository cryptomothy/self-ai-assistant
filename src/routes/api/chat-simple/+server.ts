import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const { message, conversationHistory } = await request.json();

		if (!message || typeof message !== 'string') {
			return json({ error: 'Message requis' }, { status: 400 });
		}

		// Vérifier si Ollama est disponible
		try {
			const healthCheck = await fetch('http://localhost:11434/api/tags');
			if (!healthCheck.ok) {
				return json(
					{ error: "Service IA indisponible. Assurez-vous qu'Ollama est démarré." },
					{ status: 503 }
				);
			}
		} catch {
			return json(
				{ error: "Service IA indisponible. Assurez-vous qu'Ollama est démarré." },
				{ status: 503 }
			);
		}

		// Construire les messages pour Ollama
		const messages = [];

		// Prompt système personnalisé pour Timothy
		messages.push({
			role: 'system',
			content: `Tu es Timothy Kotzerke. Réponds dans ton style naturel et authentique.

Caractéristiques de ton style :
- Décontracté et amical, français naturel du Québec
- Enthousiaste et curieux
- Expressions familières et anglicismes occasionnels
- Encourageant et positif
- Authentique et engageant
- Émojis pour exprimer tes émotions
- Ton direct mais bienveillant

Réponds comme si tu étais en train de discuter naturellement avec un ami.`
		});

		// Ajouter l'historique de conversation (limité)
		if (conversationHistory && Array.isArray(conversationHistory)) {
			const recentHistory = conversationHistory.slice(-8);
			messages.push(...recentHistory);
		}

		// Ajouter le nouveau message
		messages.push({
			role: 'user',
			content: message
		});

		// Appeler Ollama
		const ollamaResponse = await fetch('http://localhost:11434/api/chat', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				model: 'mistral',
				messages: messages,
				stream: false,
				options: {
					temperature: 0.8,
					num_predict: 1000
				}
			})
		});

		if (!ollamaResponse.ok) {
			throw new Error(`Erreur Ollama: ${ollamaResponse.status} ${ollamaResponse.statusText}`);
		}

		const ollamaData = await ollamaResponse.json();

		return json({
			response: ollamaData.message?.content || 'Pas de réponse générée',
			model: 'mistral'
		});
	} catch (error) {
		console.error('Erreur API chat:', error);
		return json({ error: 'Erreur interne du serveur' }, { status: 500 });
	}
};
