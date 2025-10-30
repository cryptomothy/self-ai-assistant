import type { Conversation, Message } from './types';

export const mockMessages: Message[] = [
	{
		id: '1',
		role: 'user',
		content: "Salut ! Comment ça va aujourd'hui ?",
		timestamp: new Date('2024-01-15T10:00:00')
	},
	{
		id: '2',
		role: 'assistant',
		content:
			"Hey ! Ça va super bien merci ! Et toi, comment tu te sens ? J'espère que ta journée se passe bien 😊",
		timestamp: new Date('2024-01-15T10:00:30')
	},
	{
		id: '3',
		role: 'user',
		content: "Ouais ça va, je travaille sur un nouveau projet en ce moment. C'est assez excitant !",
		timestamp: new Date('2024-01-15T10:01:00')
	},
	{
		id: '4',
		role: 'assistant',
		content:
			"Oh cool ! C'est quoi comme projet ? J'adore quand tu me parles de tes trucs, ça me donne toujours envie de faire des choses créatives aussi haha",
		timestamp: new Date('2024-01-15T10:01:15')
	},
	{
		id: '5',
		role: 'user',
		content:
			"C'est une interface de chat avec de l'IA, un peu comme ChatGPT mais personnalisée avec mon style de conversation",
		timestamp: new Date('2024-01-15T10:02:00')
	},
	{
		id: '6',
		role: 'assistant',
		content:
			"Waouh c'est génial ça ! Donc en gros tu veux créer une IA qui parle comme toi ? C'est super meta comme concept, j'adore ! Tu utilises quoi comme techno pour ça ?",
		timestamp: new Date('2024-01-15T10:02:20')
	}
];

export const mockConversations: Conversation[] = [
	{
		id: '1',
		title: 'Nouveau projet IA',
		messages: mockMessages,
		createdAt: new Date('2024-01-15T10:00:00'),
		updatedAt: new Date('2024-01-15T10:02:20')
	},
	{
		id: '2',
		title: 'Discussion sur SvelteKit',
		messages: [
			{
				id: '7',
				role: 'user',
				content: 'Tu penses quoi de SvelteKit par rapport à Next.js ?',
				timestamp: new Date('2024-01-14T15:30:00')
			},
			{
				id: '8',
				role: 'assistant',
				content:
					"Franchement j'adore SvelteKit ! C'est plus simple que Next.js je trouve, moins de boilerplate et la syntaxe Svelte est vraiment intuitive. Et toi tu préfères quoi ?",
				timestamp: new Date('2024-01-14T15:30:25')
			}
		],
		createdAt: new Date('2024-01-14T15:30:00'),
		updatedAt: new Date('2024-01-14T15:30:25')
	},
	{
		id: '3',
		title: 'Idées pour le weekend',
		messages: [
			{
				id: '9',
				role: 'user',
				content: "J'ai envie de faire quelque chose de créatif ce weekend",
				timestamp: new Date('2024-01-13T18:00:00')
			},
			{
				id: '10',
				role: 'assistant',
				content:
					'Oh super ! Tu pourrais essayer de faire de la photo, ou peut-être commencer un petit projet de code ? Ou alors quelque chose de complètement différent comme de la cuisine ou du dessin ?',
				timestamp: new Date('2024-01-13T18:00:15')
			}
		],
		createdAt: new Date('2024-01-13T18:00:00'),
		updatedAt: new Date('2024-01-13T18:00:15')
	}
];
