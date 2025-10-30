export interface Message {
	id: string;
	role: 'user' | 'assistant';
	content: string;
	timestamp: Date;
}

export interface Conversation {
	id: string;
	title: string;
	createdAt: Date;
	updatedAt: Date;
	messages?: Message[];
}

export interface ConversationWithMessages extends Conversation {
	messages: Message[];
}

export class ConversationAPI {
	/**
	 * Récupère toutes les conversations
	 */
	static async getAllConversations(): Promise<Conversation[]> {
		const response = await fetch('/api/conversations');
		if (!response.ok) {
			throw new Error('Erreur lors de la récupération des conversations');
		}
		const conversations = await response.json();
		
		// Convertir les dates
		return conversations.map((conv: any) => ({
			...conv,
			createdAt: new Date(conv.createdAt),
			updatedAt: new Date(conv.updatedAt)
		}));
	}

	/**
	 * Récupère une conversation avec ses messages
	 */
	static async getConversation(id: string): Promise<ConversationWithMessages> {
		const response = await fetch(`/api/conversations/${id}`);
		if (!response.ok) {
			throw new Error('Erreur lors de la récupération de la conversation');
		}
		const conversation = await response.json();
		
		// Convertir les dates
		return {
			...conversation,
			createdAt: new Date(conversation.createdAt),
			updatedAt: new Date(conversation.updatedAt),
			messages: conversation.messages.map((msg: any) => ({
				...msg,
				timestamp: new Date(msg.timestamp)
			}))
		};
	}

	/**
	 * Crée une nouvelle conversation
	 */
	static async createConversation(title?: string): Promise<Conversation> {
		const response = await fetch('/api/conversations', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ title })
		});
		
		if (!response.ok) {
			throw new Error('Erreur lors de la création de la conversation');
		}
		
		const conversation = await response.json();
		return {
			...conversation,
			createdAt: new Date(conversation.createdAt),
			updatedAt: new Date(conversation.updatedAt)
		};
	}

	/**
	 * Met à jour le titre d'une conversation
	 */
	static async updateConversationTitle(id: string, title: string): Promise<void> {
		const response = await fetch(`/api/conversations/${id}`, {
			method: 'PUT',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ title })
		});
		
		if (!response.ok) {
			throw new Error('Erreur lors de la mise à jour de la conversation');
		}
	}

	/**
	 * Supprime une conversation
	 */
	static async deleteConversation(id: string): Promise<void> {
		const response = await fetch(`/api/conversations/${id}`, {
			method: 'DELETE'
		});
		
		if (!response.ok) {
			throw new Error('Erreur lors de la suppression de la conversation');
		}
	}

	/**
	 * Envoie un message et récupère la réponse de l'IA
	 */
	static async sendMessage(conversationId: string, message: string): Promise<{
		response: string;
		model: string;
		messageId: string;
		userMessageId: string;
	}> {
		const response = await fetch('/api/chat', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				message,
				conversationId
			})
		});

		if (!response.ok) {
			const errorData = await response.json();
			throw new Error(errorData.error || 'Erreur lors de l\'envoi du message');
		}

		return await response.json();
	}
}
