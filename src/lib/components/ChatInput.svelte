<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Textarea } from '$lib/components/ui/textarea';
	import { Send } from 'lucide-svelte';
	import { createEventDispatcher } from 'svelte';

	const dispatch = createEventDispatcher<{
		send: { message: string };
	}>();

	export let disabled = false;

	let message = '';
	let textareaElement: any;

	function handleSubmit() {
		if (message.trim() && !disabled) {
			dispatch('send', { message: message.trim() });
			message = '';
			// Reset textarea height
			if (textareaElement) {
				textareaElement.style.height = 'auto';
			}
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			handleSubmit();
		}
	}

	function autoResize() {
		if (textareaElement) {
			textareaElement.style.height = 'auto';
			textareaElement.style.height = textareaElement.scrollHeight + 'px';
		}
	}
</script>

<div class="border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
	<div class="mx-auto max-w-4xl p-4 md:p-6">
		<div class="relative">
			<div class="flex items-center gap-2 md:gap-3">
				<textarea
					bind:this={textareaElement}
					bind:value={message}
					on:keydown={handleKeydown}
					on:input={autoResize}
					placeholder={disabled ? "L'IA est en train de répondre..." : 'Écrivez votre message...'}
					{disabled}
					class="max-h-32 min-h-[44px] w-full resize-none rounded-md border-2 border-input bg-background px-3 py-2 text-sm leading-relaxed transition-colors focus:border-ring/50 md:min-h-[52px] md:px-4 md:py-3"
					rows={1}
				></textarea>

				<button
					on:click={handleSubmit}
					disabled={!message.trim() || disabled}
					class="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground transition-all duration-200 hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 md:h-12 md:w-12"
				>
					<Send class="h-4 w-4" />
					<span class="sr-only">Envoyer le message</span>
				</button>
			</div>

			<div
				class="mt-2 flex flex-col gap-2 md:mt-3 md:flex-row md:items-center md:justify-between md:gap-0"
			>
				<p class="text-center font-mono text-xs text-muted-foreground/70 md:text-left">
					<span class="hidden md:inline">
						<kbd class="rounded bg-muted px-1.5 py-0.5 text-xs">Entrée</kbd> pour envoyer •
						<kbd class="rounded bg-muted px-1.5 py-0.5 text-xs">Shift+Entrée</kbd> nouvelle ligne
					</span>
					<span class="md:hidden"> Appuyez sur le bouton pour envoyer </span>
				</p>
				<div class="text-center font-mono text-xs text-muted-foreground/50 md:text-right">
					{message.length} caractères
				</div>
			</div>
		</div>
	</div>
</div>
