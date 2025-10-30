<script lang="ts">
	export let size: 'sm' | 'md' | 'lg' = 'md';
	export let text: string = 'Chargement...';

	const sizeClasses = {
		sm: 'h-4 w-4',
		md: 'h-6 w-6',
		lg: 'h-8 w-8'
	};
</script>

<div class="flex flex-col items-center justify-center gap-3">
	<div
		class="animate-spin rounded-full border-2 border-muted border-t-primary {sizeClasses[size]}"
	></div>
	{#if text}
		<p class="text-sm text-muted-foreground">{text}</p>
	{/if}
</div>
