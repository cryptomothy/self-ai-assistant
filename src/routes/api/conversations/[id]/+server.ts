import { json } from '@sveltejs/kit';
import { ConversationService } from '$lib/server/conversation';
import type { RequestHandler } from './$types';

// GET /api/conversations/[id] - Récupérer une conversation avec ses messages
export const GET: RequestHandler = async ({ params }) => {
	try {
		const conversation = await ConversationService.getConversationWithMessages(params.id);
		
		if (!conversation) {
			return json({ error: 'Conversation non trouvée' }, { status: 404 });
		}
		
		return json(conversation);
	} catch (error) {
		console.error('Erreur lors de la récupération de la conversation:', error);
		return json({ error: 'Erreur interne du serveur' }, { status: 500 });
	}
};

// PUT /api/conversations/[id] - Mettre à jour le titre d'une conversation
export const PUT: RequestHandler = async ({ params, request }) => {
	try {
		const { title } = await request.json();
		
		if (!title || typeof title !== 'string') {
			return json({ error: 'Titre requis' }, { status: 400 });
		}
		
		await ConversationService.updateConversationTitle(params.id, title);
		return json({ success: true });
	} catch (error) {
		console.error('Erreur lors de la mise à jour de la conversation:', error);
		return json({ error: 'Erreur interne du serveur' }, { status: 500 });
	}
};

// DELETE /api/conversations/[id] - Supprimer une conversation
export const DELETE: RequestHandler = async ({ params }) => {
	try {
		await ConversationService.deleteConversation(params.id);
		return json({ success: true });
	} catch (error) {
		console.error('Erreur lors de la suppression de la conversation:', error);
		return json({ error: 'Erreur interne du serveur' }, { status: 500 });
	}
};
