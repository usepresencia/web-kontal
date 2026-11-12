'use client';

import { Button } from '@/lib/_components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    MODAL_CLASS,
} from '@/lib/_components/ui/dialog';
import type { WhatsAppConnection } from '@/lib/api/schemas/whatsapp';
import { ChevronLeft, ChevronRight, MessageCircle, Smartphone } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { WhatsAppConversationTransport } from '../_utils/whatsapp-conversation-transport';
import { ConversationPanel } from './conversation-panel';
import { WhatsAppProviderBadge } from './whatsapp-provider-badge';

export interface InformationRequest {
    recipient: { name: string; phone: string };
    title: string;
    detail: string;
}

/** Botão "Solicitar informação": abre o modal com as conexões disponíveis e a conversa com o destinatário. */
export function RequestInformationButton({
    request,
    connections,
    transport,
}: {
    request: InformationRequest;
    connections: () => Promise<WhatsAppConnection[]>;
    transport: WhatsAppConversationTransport;
}) {
    const [open, setOpen] = useState(false);
    const [available, setAvailable] = useState<WhatsAppConnection[] | null>(null);
    const [selected, setSelected] = useState<WhatsAppConnection | null>(null);
    const loadConnections = useRef(connections);
    useEffect(() => {
        loadConnections.current = connections;
    });

    useEffect(() => {
        if (!open) return;
        let active = true;
        setSelected(null);
        setAvailable(null);
        void loadConnections
            .current()
            .then(
                rows =>
                    active && setAvailable(rows.filter(c => c.status === 'CONNECTED' && c.canSend)),
            )
            .catch(() => active && setAvailable([]));
        return () => {
            active = false;
        };
    }, [open]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="save"
                    size="action"
                    className="bg-card text-foreground border-border hover:bg-muted border"
                >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    Solicitar informação
                </Button>
            </DialogTrigger>
            <DialogContent className={MODAL_CLASS}>
                <DialogHeader className="space-y-0.5">
                    <div className="flex items-center gap-1">
                        {selected && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="-ml-2 size-8 rounded-full"
                                aria-label="Voltar para as conexões"
                                onClick={() => setSelected(null)}
                            >
                                <ChevronLeft className="size-5" aria-hidden="true" />
                            </Button>
                        )}
                        <DialogTitle className="font-display text-xl font-bold tracking-tight">
                            Solicitar informação
                        </DialogTitle>
                    </div>
                    <DialogDescription className="text-sm">
                        {request.recipient.name} · {request.recipient.phone}
                    </DialogDescription>
                </DialogHeader>
                <div className="mt-4 space-y-4">
                    <div className="bg-background/70 rounded-2xl p-4">
                        <p className="text-foreground text-sm font-medium">{request.title}</p>
                        <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                            {request.detail}
                        </p>
                    </div>
                    {selected ? (
                        <ConversationPanel
                            connection={selected}
                            request={request}
                            transport={transport}
                        />
                    ) : available === null ? (
                        <p className="text-muted-foreground py-6 text-center text-sm">
                            Carregando…
                        </p>
                    ) : available.length === 0 ? (
                        <p className="text-muted-foreground py-6 text-center text-sm">
                            Nenhuma conexão de WhatsApp disponível para envio. Conecte um número em
                            Meu perfil.
                        </p>
                    ) : (
                        <ul aria-label="Conexões disponíveis" className="space-y-2">
                            {available.map(connection => (
                                <li key={connection.id}>
                                    <button
                                        type="button"
                                        onClick={() => setSelected(connection)}
                                        className="group hover:bg-muted/50 focus-visible:ring-ring bg-background/70 flex w-full items-center gap-3 rounded-2xl p-4 text-left focus-visible:ring-2 focus-visible:outline-none"
                                    >
                                        <span className="bg-positive/10 flex size-10 shrink-0 items-center justify-center rounded-2xl">
                                            <Smartphone
                                                className="text-positive size-5"
                                                aria-hidden="true"
                                            />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="text-foreground block truncate text-sm font-medium">
                                                {connection.displayName ?? 'WhatsApp da empresa'}
                                            </span>
                                            <span className="text-muted-foreground block text-xs">
                                                {connection.phoneNumber ??
                                                    'Número não identificado'}
                                            </span>
                                        </span>
                                        <WhatsAppProviderBadge provider={connection.provider} />
                                        <ChevronRight
                                            className="text-muted-foreground size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
