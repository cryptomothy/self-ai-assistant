<script lang="ts">
	import { Avatar, AvatarFallback } from '$lib/components/ui/avatar';
</script>

<div
	class="group relative flex gap-3 px-3 py-4 transition-colors hover:bg-muted/30 md:gap-4 md:px-4 md:py-6"
>
	<div class="flex-shrink-0">
		<Avatar class="h-8 w-8 md:h-9 md:w-9">
			<AvatarFallback class="bg-green-500 text-xs font-semibold text-white">AI</AvatarFallback>
		</Avatar>
	</div>

	<div class="min-w-0 flex-1 space-y-1 md:space-y-2">
		<div class="flex flex-col gap-1 md:flex-row md:items-baseline md:gap-3">
			<span class="text-sm font-semibold">Assistant</span>
			<span class="font-mono text-xs text-muted-foreground/80 italic">en train d'écrire...</span>
		</div>

		<div class="text-sm leading-relaxed">
			<div class="typing-indicator py-1">
				<div class="typing-dot"></div>
				<div class="typing-dot"></div>
				<div class="typing-dot"></div>
			</div>
		</div>
	</div>
</div>
