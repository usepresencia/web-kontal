import { cn } from '@/lib/_utils/cn';
import { formatDateTime } from '@/lib/_utils/dates';
import type { ConversationMessage } from '@/lib/api/schemas/whatsapp-conversation';
import { useEffect, useRef } from 'react';

/** Histórico da conversa em bolhas: o que a empresa enviou à direita e a resposta do contato à esquerda. */
export function ConversationChat({ messages }: { messages: ConversationMessage[] }) {
    const end = useRef<HTMLDivElement>(null);
    useEffect(() => {
        end.current?.scrollIntoView?.({ block: 'end' });
    }, [messages.length]);
    return (
        <div
            role="log"
            aria-label="Mensagens da conversa"
            className="bg-background/70 flex h-72 flex-col gap-2 overflow-y-auto rounded-2xl p-4"
        >
            {messages.length === 0 && (
                <p className="text-muted-foreground m-auto text-center text-sm">
                    Nenhuma mensagem trocada com este contato ainda.
                </p>
            )}
            {messages.map(message => {
                const mine = message.direction === 'OUTBOUND';
                return (
                    <div
                        key={message.id}
                        className={cn(
                            'max-w-[85%] rounded-2xl px-4 py-2 text-sm break-words whitespace-pre-wrap',
                            mine
                                ? 'bg-primary text-card self-end rounded-br-md'
                                : 'bg-card text-foreground self-start rounded-bl-md shadow-sm',
                        )}
                    >
                        {message.body}
                        <time
                            dateTime={message.sentAt}
                            className={cn(
                                'mt-1 block text-right text-[11px]',
                                mine ? 'text-card/70' : 'text-muted-foreground',
                            )}
                        >
                            {formatDateTime(message.sentAt, { timeStyle: 'short' })}
                        </time>
                    </div>
                );
            })}
            <div ref={end} />
        </div>
    );
}
