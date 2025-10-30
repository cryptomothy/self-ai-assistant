import { db } from './db';
import { conversation, message, type Conversation, type Message } from './db/schema';
import { eq, desc } from 'drizzle-orm';

export interface ConversationWithMessages extends Conversation {
	messages: Message[];
}

export class ConversationService {
	/**
	 * Crée une nouvelle conversation
	 */
	static async createConversation(title: string = 'Nouvelle conversation'): Promise<Conversation> {
		const now = new Date();
		const conversationId = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

		const [newConversation] = await db
			.insert(conversation)
			.values({
				id: conversationId,
				title,
				createdAt: now,
				updatedAt: now
			})
			.returning();

		return newConversation;
	}

	/**
	 * Récupère toutes les conversations (sans les messages)
	 */
	static async getAllConversations(): Promise<Conversation[]> {
		return await db
			.select()
			.from(conversation)
			.orderBy(desc(conversation.updatedAt));
	}

	/**
	 * Récupère une conversation avec ses messages
	 */
	static async getConversationWithMessages(conversationId: string): Promise<ConversationWithMessages | null> {
		// Récupérer la conversation
		const [conv] = await db
			.select()
			.from(conversation)
			.where(eq(conversation.id, conversationId));

		if (!conv) {
			return null;
		}

		// Récupérer les messages
		const messages = await db
			.select()
			.from(message)
			.where(eq(message.conversationId, conversationId))
			.orderBy(message.timestamp);

		return {
			...conv,
			messages
		};
	}

	/**
	 * Ajoute un message à une conversation
	 */
	static async addMessage(
		conversationId: string,
		role: 'user' | 'assistant',
		content: string
	): Promise<Message> {
		const now = new Date();
		const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

		// Insérer le message
		const [newMessage] = await db
			.insert(message)
			.values({
				id: messageId,
				conversationId,
				role,
				content,
				timestamp: now
			})
			.returning();

		// Mettre à jour le timestamp de la conversation
		await db
			.update(conversation)
			.set({ updatedAt: now })
			.where(eq(conversation.id, conversationId));

		return newMessage;
	}

	/**
	 * Met à jour le titre d'une conversation
	 */
	static async updateConversationTitle(conversationId: string, title: string): Promise<void> {
		await db
			.update(conversation)
			.set({ 
				title,
				updatedAt: new Date()
			})
			.where(eq(conversation.id, conversationId));
	}

	/**
	 * Supprime une conversation et tous ses messages
	 */
	static async deleteConversation(conversationId: string): Promise<void> {
		await db
			.delete(conversation)
			.where(eq(conversation.id, conversationId));
		// Les messages sont supprimés automatiquement grâce à ON DELETE CASCADE
	}

	/**
	 * Génère un titre automatique basé sur le premier message
	 */
	static generateTitle(firstMessage: string): string {
		// Nettoyer et tronquer le message
		const cleaned = firstMessage
			.replace(/[^\w\s\u00C0-\u017F]/g, '') // Garder seulement lettres, chiffres, espaces et accents
			.trim();
		
		if (cleaned.length <= 30) {
			return cleaned || 'Nouvelle conversation';
		}
		
		// Tronquer au dernier mot complet avant 30 caractères
		const truncated = cleaned.substring(0, 30);
		const lastSpace = truncated.lastIndexOf(' ');
		
		if (lastSpace > 15) { // Si on a au moins 15 caractères avant le dernier espace
			return truncated.substring(0, lastSpace) + '...';
		}
		
		return truncated + '...';
	}

	/**
	 * Récupère les messages d'une conversation pour l'historique de l'IA
	 */
	static async getConversationHistory(conversationId: string, limit: number = 10): Promise<Array<{role: 'user' | 'assistant', content: string}>> {
		const messages = await db
			.select({
				role: message.role,
				content: message.content
			})
			.from(message)
			.where(eq(message.conversationId, conversationId))
			.orderBy(desc(message.timestamp))
			.limit(limit);

		// Inverser pour avoir l'ordre chronologique
		return messages.reverse();
	}
}
