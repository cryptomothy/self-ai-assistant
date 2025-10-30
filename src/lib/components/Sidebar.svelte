<script lang="ts">
	import type { Conversation } from '$lib/services/conversation';
	import { Button } from '$lib/components/ui/button';
	import { ScrollArea } from '$lib/components/ui/scroll-area';
	import { Separator } from '$lib/components/ui/separator';
	import { Plus, MessageSquare, Trash2 } from 'lucide-svelte';
	import { createEventDispatcher } from 'svelte';
	import { cn } from '$lib/utils';

	export let conversations: Conversation[] = [];
	export let activeConversationId: string | null = null;
	export let isOpen = false; // Pour la gestion mobile
	export let isLoading = false; // État de chargement des conversations

	const dispatch = createEventDispatcher<{
		'new-conversation': void;
		'select-conversation': { id: string };
		'delete-conversation': { id: string };
		'close-mobile': void; // Pour fermer la sidebar mobile
	}>();

	function handleSelectConversation(id: string) {
		dispatch('select-conversation', { id });
		// Fermer la sidebar sur mobile après sélection
		dispatch('close-mobile');
	}

	function formatDate(date: Date) {
		const now = new Date();
		const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

		if (diffInDays === 0) return "Aujourd'hui";
		if (diffInDays === 1) return 'Hier';
		if (diffInDays < 7) return `Il y a ${diffInDays} jours`;

		return date.toLocaleDateString('fr-FR', {
			day: 'numeric',
			month: 'short'
		});
	}

	function truncateTitle(title: string, maxLength = 25) {
		return title.length > maxLength ? title.substring(0, maxLength) + '...' : title;
	}
</script>

<div
	class={cn(
		'flex h-full w-72 flex-col border-r bg-background transition-transform duration-300 ease-in-out',
		'md:relative md:translate-x-0',
		'fixed inset-y-0 left-0 z-[100]',
		isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
	)}
>
	<!-- Header -->
	<div class="flex-shrink-0 p-6">
		<button
			on:click={() => dispatch('new-conversation')}
			class="flex h-11 w-full items-center justify-start gap-3 rounded-md border border-input bg-background px-4 font-medium hover:bg-accent hover:text-accent-foreground"
		>
			<Plus class="h-4 w-4" />
			Nouvelle conversation
		</button>
	</div>

	<Separator />

	<!-- Conversations List -->
	<div class="flex-1 overflow-hidden">
		<ScrollArea class="h-full">
			<div class="space-y-1 p-4">
				{#if isLoading}
					<div class="flex items-center justify-center py-8">
						<div class="text-sm text-muted-foreground">Chargement des conversations...</div>
					</div>
				{:else if conversations.length === 0}
					<div class="flex flex-col items-center justify-center py-8 text-center">
						<MessageSquare class="mb-2 h-8 w-8 text-muted-foreground/50" />
						<div class="text-sm text-muted-foreground">Aucune conversation</div>
						<div class="mt-1 text-xs text-muted-foreground/70">
							Créez-en une nouvelle pour commencer
						</div>
					</div>
				{:else}
					{#each conversations as conversation (conversation.id)}
						<div class="group relative">
							<button
								class={cn(
									'flex h-auto w-full items-start justify-start gap-3 rounded-md p-4 text-left transition-all duration-200 hover:bg-muted/60',
									activeConversationId === conversation.id && 'bg-muted/80 shadow-sm'
								)}
								on:click={() => handleSelectConversation(conversation.id)}
							>
								<MessageSquare class="mt-0.5 h-4 w-4 shrink-0" />
								<div class="min-w-0 flex-1">
									<div class="mb-1 truncate text-sm leading-tight font-medium">
										{truncateTitle(conversation.title, 30)}
									</div>
									<div class="font-mono text-xs text-muted-foreground/80">
										{formatDate(conversation.updatedAt)}
									</div>
								</div>
							</button>

							<!-- Delete button (visible on hover) -->
							<button
								class="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md opacity-0 transition-all duration-200 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive"
								on:click={(event) => {
									console.log('🔥 Delete button clicked', conversation.id);
									event.stopPropagation();
									dispatch('delete-conversation', { id: conversation.id });
								}}
							>
								<Trash2 class="h-3.5 w-3.5" />
								<span class="sr-only">Supprimer la conversation</span>
							</button>
						</div>
					{/each}
				{/if}
			</div>
		</ScrollArea>
	</div>
</div>
