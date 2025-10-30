import { json } from '@sveltejs/kit';
import { ConversationService } from '$lib/server/conversation';
import type { RequestHandler } from './$types';

// GET /api/conversations - Récupérer toutes les conversations
export const GET: RequestHandler = async () => {
	try {
		const conversations = await ConversationService.getAllConversations();
		return json(conversations);
	} catch (error) {
		console.error('Erreur lors de la récupération des conversations:', error);
		return json({ error: 'Erreur interne du serveur' }, { status: 500 });
	}
};

// POST /api/conversations - Créer une nouvelle conversation
export const POST: RequestHandler = async ({ request }) => {
	try {
		const { title } = await request.json();
		
		const conversation = await ConversationService.createConversation(title);
		return json(conversation, { status: 201 });
	} catch (error) {
		console.error('Erreur lors de la création de conversation:', error);
		return json({ error: 'Erreur interne du serveur' }, { status: 500 });
	}
};
