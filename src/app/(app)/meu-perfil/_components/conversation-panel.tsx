'use client';

import { Badge } from '@/lib/_components/ui/badge';
import { Button } from '@/lib/_components/ui/button';
import { formatDateTime } from '@/lib/_utils/dates';
import { notify } from '@/lib/_utils/notify';
import type { WhatsAppConnection } from '@/lib/api/schemas/whatsapp';
import type { WhatsAppConversation } from '@/lib/api/schemas/whatsapp-conversation';
import type { MessageTemplate } from '@/lib/api/schemas/whatsapp-template';
import type { WhatsAppResult } from '@/lib/api/whatsapp-action-result';
import { Clock, FileText, Hourglass, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { WhatsAppConversationTransport } from '../_utils/whatsapp-conversation-transport';
import { ConversationChat } from './conversation-chat';
import { ConversationTemplateSender } from './conversation-template-sender';
import type { InformationRequest } from './request-information-dialog';
import { WhatsAppProviderBadge } from './whatsapp-provider-badge';

const POLL_MS = 5000;
const TEXTAREA_CLASS =
    'bg-background focus-visible:ring-ring w-full resize-none rounded-2xl border-0 p-4 text-sm outline-none focus-visible:ring-2';

/** Conversa com o contato pela conexão escolhida: minichat, texto livre quando permitido e envio de template. */
export function ConversationPanel({
    connection,
    request,
    transport,
}: {
    connection: WhatsAppConnection;
    request: InformationRequest;
    transport: WhatsAppConversationTransport;
}) {
    const phone = request.recipient.phone;
    const [conversation, setConversation] = useState<WhatsAppConversation | null>(null);
    const [templates, setTemplates] = useState<MessageTemplate[]>([]);
    const [choosingTemplate, setChoosingTemplate] = useState(false);
    const [text, setText] = useState('');
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const alive = useRef(true);

    useEffect(() => {
        alive.current = true;
        return () => {
            alive.current = false;
        };
    }, []);

    const load = useCallback(async () => {
        const response = await transport.conversation(connection.id, phone).catch(() => null);
        if (!alive.current) return;
        if (response?.ok) setConversation(response.data);
        else setError(response?.message ?? 'Não foi possível carregar a conversa.');
    }, [transport, connection.id, phone]);

    useEffect(() => {
        void load();
        const timer = window.setInterval(() => void load(), POLL_MS);
        return () => window.clearInterval(timer);
    }, [load]);

    useEffect(() => {
        void transport.templates(connection.provider).then(response => {
            if (alive.current && response.ok) setTemplates(response.data);
        });
    }, [transport, connection.provider]);

    const submit = async (run: () => Promise<WhatsAppResult<WhatsAppConversation>>) => {
        setPending(true);
        setError('');
        const response = await run().catch(() => null);
        if (!alive.current) return false;
        setPending(false);
        if (response?.ok) {
            setConversation(response.data);
            return true;
        }
        const message = response?.message ?? 'Não foi possível enviar a mensagem.';
        setError(message);
        notify('error', message);
        return false;
    };

    const sendText = async () => {
        if (!text.trim()) return;
        if (await submit(() => transport.sendText(connection.id, phone, text.trim()))) setText('');
    };
    const sendTemplate = async (template: MessageTemplate, parameters: string[]) => {
        if (
            await submit(() =>
                transport.sendTemplate(connection.id, phone, template.id, parameters),
            )
        ) {
            setChoosingTemplate(false);
            notify('success', 'Template enviado.');
        }
    };

    const window24 = conversation?.window;
    const official = connection.provider === 'META';
    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <WhatsAppProviderBadge provider={connection.provider} />
                    {official && window24 && (
                        <Badge variant={window24.open ? 'default' : 'secondary'} className="gap-1">
                            {window24.open ? (
                                <Clock className="size-3" aria-hidden="true" />
                            ) : (
                                <Hourglass className="size-3" aria-hidden="true" />
                            )}
                            {window24.open && window24.expiresAt
                                ? `Janela aberta até ${formatDateTime(window24.expiresAt, { dateStyle: 'short', timeStyle: 'short' })}`
                                : 'Aguardando abrir janela'}
                        </Badge>
                    )}
                </div>
            </div>
            <ConversationChat messages={conversation?.messages ?? []} />
            {error && (
                <p role="alert" className="text-destructive text-sm">
                    {error}
                </p>
            )}
            {choosingTemplate ? (
                <ConversationTemplateSender
                    templates={templates}
                    context={{
                        recipientName: request.recipient.name,
                        recipientPhone: phone,
                        title: request.title,
                        detail: request.detail,
                    }}
                    pending={pending}
                    onSend={sendTemplate}
                    onCancel={() => setChoosingTemplate(false)}
                />
            ) : (
                <div className="space-y-3">
                    {conversation?.canSendText ? (
                        <textarea
                            aria-label="Mensagem"
                            value={text}
                            onChange={event => setText(event.target.value)}
                            rows={3}
                            maxLength={1000}
                            placeholder="Escreva uma mensagem"
                            className={TEXTAREA_CLASS}
                        />
                    ) : (
                        conversation && (
                            <p className="bg-background/70 text-muted-foreground rounded-2xl p-4 text-sm">
                                Aguarde a resposta do contato ou envie um template aprovado.
                            </p>
                        )
                    )}
                    <div className="flex flex-wrap justify-end gap-3">
                        <Button
                            type="button"
                            variant="save"
                            size="action"
                            className="bg-card text-foreground border-border hover:bg-muted border"
                            disabled={pending}
                            onClick={() => setChoosingTemplate(true)}
                        >
                            <FileText className="size-4" aria-hidden="true" />
                            Enviar template
                        </Button>
                        {conversation?.canSendText && (
                            <Button
                                type="button"
                                variant="save"
                                size="action"
                                disabled={pending || !text.trim()}
                                onClick={() => void sendText()}
                            >
                                <Send className="text-accent size-4" aria-hidden="true" />
                                Enviar
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
