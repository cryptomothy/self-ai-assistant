<script lang="ts">
	import type { Message } from '$lib/services/conversation';
	import { Avatar, AvatarFallback } from '$lib/components/ui/avatar';
	import { cn } from '$lib/utils';

	export let message: Message;

	$: isUser = message.role === 'user';
	$: initials = isUser ? 'TK' : 'AI';
	$: avatarClass = isUser ? 'bg-blue-500' : 'bg-green-500';
</script>

<div
	class={cn(
		'group relative flex gap-3 px-3 py-4 transition-colors hover:bg-muted/30 md:gap-4 md:px-4 md:py-6',
		isUser ? 'bg-muted/10' : ''
	)}
>
	<div class="flex-shrink-0">
		<Avatar class="h-8 w-8 md:h-9 md:w-9">
			<AvatarFallback class={cn('text-xs font-semibold text-white', avatarClass)}>
				{initials}
			</AvatarFallback>
		</Avatar>
	</div>

	<div class="min-w-0 flex-1 space-y-1 md:space-y-2">
		<div class="flex flex-col gap-1 md:flex-row md:items-baseline md:gap-3">
			<span class="text-sm font-semibold">
				{isUser ? 'Vous' : 'Assistant'}
			</span>
			<span class="font-mono text-xs text-muted-foreground/80">
				{message.timestamp.toLocaleTimeString('fr-FR', {
					hour: '2-digit',
					minute: '2-digit'
				})}
			</span>
		</div>

		<div
			class="prose prose-sm max-w-none text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground md:text-sm"
		>
			{message.content}
		</div>
	</div>
</div>
