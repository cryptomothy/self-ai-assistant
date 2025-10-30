<script lang="ts">
	import { onMount } from 'svelte';
	import {
		ConversationAPI,
		type Conversation,
		type ConversationWithMessages,
		type Message
	} from '$lib/services/conversation';
	import Sidebar from '$lib/components/Sidebar.svelte';
	import ChatMessage from '$lib/components/ChatMessage.svelte';
	import ChatInput from '$lib/components/ChatInput.svelte';
	import TypingIndicator from '$lib/components/TypingIndicator.svelte';
	import LoadingSpinner from '$lib/components/LoadingSpinner.svelte';
	import { Menu, X } from 'lucide-svelte';
	import { ScrollArea } from '$lib/components/ui/scroll-area';
	import { MessageSquare, Plus } from 'lucide-svelte';

	let conversations: Conversation[] = [];
	let activeConversationId: string | null = null;
	let activeConversation: ConversationWithMessages | null = null;
	let messagesEndElement: HTMLDivElement;
	let isTyping = false;
	let isMobileSidebarOpen = false;
	let isLoading = true;
	let isLoadingConversations = true;

	// Charger les conversations au démarrage
	onMount(async () => {
		try {
			conversations = await ConversationAPI.getAllConversations();
			isLoadingConversations = false;

			// Sélectionner la première conversation s'il y en a une
			if (conversations.length > 0) {
				await selectConversation(conversations[0].id);
			} else {
				isLoading = false;
			}
		} catch (error) {
			console.error('Erreur lors du chargement des conversations:', error);
			isLoadingConversations = false;
			isLoading = false;
		}
	});

	async function selectConversation(conversationId: string) {
		try {
			isLoading = true;
			activeConversationId = conversationId;
			activeConversation = await ConversationAPI.getConversation(conversationId);

			// Attendre un peu pour que le DOM se mette à jour
			setTimeout(() => {
				isLoading = false;
				scrollToBottom();
			}, 100);
		} catch (error) {
			console.error('Erreur lors du chargement de la conversation:', error);
			isLoading = false;
		}
	}

	async function handleNewConversation() {
		try {
			const newConversation = await ConversationAPI.createConversation();

			// Ajouter la nouvelle conversation en tête de liste
			conversations = [newConversation, ...conversations];

			// Sélectionner la nouvelle conversation
			activeConversationId = newConversation.id;
			activeConversation = {
				...newConversation,
				messages: []
			};

			// Fermer la sidebar mobile
			handleCloseMobileSidebar();

			isLoading = false;
		} catch (error) {
			console.error('Erreur lors de la création de conversation:', error);
		}
	}

	async function handleSelectConversation(event: CustomEvent<{ id: string }>) {
		await selectConversation(event.detail.id);
		handleCloseMobileSidebar();
	}

	function handleCloseMobileSidebar() {
		isMobileSidebarOpen = false;
	}

	function handleToggleMobileSidebar() {
		isMobileSidebarOpen = !isMobileSidebarOpen;
	}

	async function handleDeleteConversation(event: CustomEvent<{ id: string }>) {
		try {
			const conversationId = event.detail.id;

			// Supprimer de la base de données
			await ConversationAPI.deleteConversation(conversationId);

			// Supprimer de la liste locale
			conversations = conversations.filter((c) => c.id !== conversationId);

			// Si c'était la conversation active, sélectionner une autre
			if (activeConversationId === conversationId) {
				if (conversations.length > 0) {
					await selectConversation(conversations[0].id);
				} else {
					activeConversationId = null;
					activeConversation = null;
					isLoading = false;
				}
			}
		} catch (error) {
			console.error('Erreur lors de la suppression de conversation:', error);
		}
	}

	async function handleSendMessage(event: CustomEvent<{ message: string }>) {
		if (!activeConversationId || !activeConversation) return;

		const messageContent = event.detail.message;

		try {
			// Ajouter le message utilisateur immédiatement à l'interface
			const tempUserMessage: Message = {
				id: `temp_${Date.now()}`,
				role: 'user',
				content: messageContent,
				timestamp: new Date()
			};

			activeConversation.messages = [...activeConversation.messages, tempUserMessage];
			scrollToBottom();

			// Afficher l'indicateur de frappe
			isTyping = true;

			// Envoyer le message à l'API
			const response = await ConversationAPI.sendMessage(activeConversationId, messageContent);

			// Remplacer le message temporaire par le vrai message avec l'ID de la DB
			const realUserMessage: Message = {
				id: response.userMessageId,
				role: 'user',
				content: messageContent,
				timestamp: new Date()
			};

			// Ajouter la réponse de l'IA
			const aiMessage: Message = {
				id: response.messageId,
				role: 'assistant',
				content: response.response,
				timestamp: new Date()
			};

			// Mettre à jour les messages (remplacer le temporaire + ajouter la réponse IA)
			activeConversation.messages = [
				...activeConversation.messages.slice(0, -1), // Enlever le message temporaire
				realUserMessage,
				aiMessage
			];

			// Mettre à jour le titre dans la liste si c'était le premier message
			if (activeConversation.messages.length === 2) {
				// Premier échange
				// Recharger les conversations pour avoir le nouveau titre
				conversations = await ConversationAPI.getAllConversations();
			}

			isTyping = false;
			scrollToBottom();
		} catch (error) {
			console.error("Erreur lors de l'envoi du message:", error);

			// Enlever le message temporaire en cas d'erreur
			if (activeConversation) {
				activeConversation.messages = activeConversation.messages.slice(0, -1);
			}

			// Afficher un message d'erreur
			const errorMessage: Message = {
				id: `error_${Date.now()}`,
				role: 'assistant',
				content: `Désolé, une erreur s'est produite : ${error instanceof Error ? error.message : 'Erreur inconnue'}`,
				timestamp: new Date()
			};

			if (activeConversation) {
				activeConversation.messages = [...activeConversation.messages, errorMessage];
			}

			isTyping = false;
			scrollToBottom();
		}
	}

	function scrollToBottom() {
		setTimeout(() => {
			if (messagesEndElement) {
				messagesEndElement.scrollIntoView({
					behavior: 'instant',
					block: 'end'
				});
				return;
			}

			// Fallback
			const scrollViewport = document.querySelector('[data-radix-scroll-area-viewport]');
			if (scrollViewport) {
				scrollViewport.scrollTop = scrollViewport.scrollHeight;
			}
		}, 100);
	}

	// Scroll automatique quand les messages changent
	$: if (activeConversation && messagesEndElement && !isLoading) {
		scrollToBottom();
	}
</script>

<div class="relative flex h-screen overflow-hidden">
	<!-- Overlay mobile -->
	{#if isMobileSidebarOpen}
		<div
			class="fixed inset-0 z-[90] bg-black/50 md:hidden"
			on:click={handleCloseMobileSidebar}
			on:keydown={(e) => e.key === 'Escape' && handleCloseMobileSidebar()}
			role="button"
			tabindex="0"
		></div>
	{/if}

	<!-- Sidebar -->
	<Sidebar
		{conversations}
		{activeConversationId}
		isOpen={isMobileSidebarOpen}
		isLoading={isLoadingConversations}
		on:new-conversation={handleNewConversation}
		on:select-conversation={handleSelectConversation}
		on:delete-conversation={handleDeleteConversation}
		on:close-mobile={handleCloseMobileSidebar}
	/>

	<!-- Main Chat Area -->
	<div class="flex min-w-0 flex-1 flex-col md:ml-0">
		{#if activeConversation}
			<!-- Chat Header -->
			<div
				class="flex-shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
			>
				<div class="flex items-center justify-between px-4 py-3 md:px-6 md:py-4">
					<!-- Bouton hamburger mobile -->
					<button
						class="flex h-10 w-10 items-center justify-center rounded-md transition-colors hover:bg-muted md:hidden"
						on:click={handleToggleMobileSidebar}
						type="button"
					>
						{#if isMobileSidebarOpen}
							<X class="h-5 w-5" />
						{:else}
							<Menu class="h-5 w-5" />
						{/if}
						<span class="sr-only">Menu</span>
					</button>

					<div class="ml-2 min-w-0 flex-1 md:ml-0">
						<h1 class="truncate text-base leading-tight font-semibold md:text-lg">
							{activeConversation.title}
						</h1>
						<p class="text-xs text-muted-foreground md:text-sm">
							{activeConversation.messages.length} message{activeConversation.messages.length !== 1
								? 's'
								: ''}
						</p>
					</div>
				</div>
			</div>

			<!-- Messages -->
			<div class="flex-1 overflow-hidden">
				{#if isLoading}
					<!-- État de loading -->
					<div class="flex h-full items-center justify-center">
						<LoadingSpinner size="lg" text="Chargement du chat..." />
					</div>
				{:else}
					<ScrollArea class="custom-scrollbar h-full" bind:this={scrollAreaElement}>
						<div class="mx-auto max-w-4xl px-2 md:px-4">
							<!-- Spacing at top -->
							<div class="h-2 md:h-4"></div>

							{#each activeConversation.messages as message (message.id)}
								<div class="message-enter">
									<ChatMessage {message} />
								</div>
							{/each}

							{#if isTyping}
								<div class="message-enter">
									<TypingIndicator />
								</div>
							{/if}

							<!-- Spacing at bottom -->
							<div class="h-2 md:h-4"></div>

							<!-- Élément de référence pour le scroll -->
							<div bind:this={messagesEndElement}></div>
						</div>
					</ScrollArea>
				{/if}
			</div>

			<!-- Input -->
			<div class="flex-shrink-0">
				<ChatInput on:send={handleSendMessage} disabled={isTyping} />
			</div>
		{:else}
			<!-- Empty State -->
			<div class="flex flex-1 flex-col">
				<!-- Header avec bouton hamburger pour l'état vide -->
				<div
					class="flex-shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:hidden"
				>
					<div class="flex items-center px-4 py-3">
						<button
							class="flex h-10 w-10 items-center justify-center rounded-md transition-colors hover:bg-muted"
							on:click={handleToggleMobileSidebar}
							type="button"
						>
							{#if isMobileSidebarOpen}
								<X class="h-5 w-5" />
							{:else}
								<Menu class="h-5 w-5" />
							{/if}
							<span class="sr-only">Menu</span>
						</button>
						<div class="ml-2 flex-1">
							<h1 class="text-base leading-tight font-semibold">Chat IA</h1>
						</div>
					</div>
				</div>

				<!-- Contenu de l'état vide -->
				<div class="flex flex-1 items-center justify-center p-4 md:p-8">
					{#if isLoading || isLoadingConversations}
						<LoadingSpinner size="lg" text="Chargement..." />
					{:else}
						<div class="max-w-md space-y-4 text-center md:space-y-6">
							<div
								class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted md:h-16 md:w-16"
							>
								<MessageSquare class="h-6 w-6 text-muted-foreground md:h-8 md:w-8" />
							</div>
							<div class="space-y-2 md:space-y-3">
								<h2 class="text-xl font-semibold tracking-tight md:text-2xl">
									Aucune conversation sélectionnée
								</h2>
								<p class="text-sm leading-relaxed text-muted-foreground md:text-base">
									<span class="hidden md:inline">
										Sélectionnez une conversation existante dans la barre latérale ou créez-en une
										nouvelle pour commencer à discuter.
									</span>
									<span class="md:hidden">
										Utilisez le menu pour accéder aux conversations ou créez-en une nouvelle.
									</span>
								</p>
							</div>
							<button
								on:click={handleNewConversation}
								class="mx-auto flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-primary-foreground hover:bg-primary/90 md:px-8"
							>
								<Plus class="h-4 w-4" />
								Nouvelle conversation
							</button>
						</div>
					{/if}
				</div>
			</div>
		{/if}
	</div>
</div>
