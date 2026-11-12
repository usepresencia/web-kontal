'use client';
import { Badge } from '@/lib/_components/ui/badge';
import { Button } from '@/lib/_components/ui/button';
import { ConfirmationDialog } from '@/lib/_components/ui/confirmation-dialog';
import { formatDateTime } from '@/lib/_utils/dates';
import type { WhatsAppConnection } from '@/lib/api/schemas/whatsapp';
import { RefreshCw, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { WhatsAppProviderBadge } from './whatsapp-provider-badge';

const STATUS_LABELS: Record<WhatsAppConnection['status'], string> = {
    CONNECTED: 'Conectado',
    PENDING: 'Aguardando conexão',
    DISCONNECTED: 'Desconectado',
    ERROR: 'Precisa de atenção',
};

const QUALITY_LABELS: Record<string, string> = { GREEN: 'Alta', YELLOW: 'Média', RED: 'Baixa' };

/** Cartão com a situação, o número e as ações da conexão de WhatsApp da empresa. */
export function WhatsAppConnectionDetails({
    connection,
    canManage,
    pending = false,
    onRefresh,
    onDisconnect,
    isPreview = false,
}: {
    connection: WhatsAppConnection;
    canManage: boolean;
    pending?: boolean;
    onRefresh: () => void;
    onDisconnect: () => Promise<void>;
    isPreview?: boolean;
}) {
    const [confirm, setConfirm] = useState(false);
    const facts = [
        { label: 'Envio de mensagens', value: connection.canSend ? 'Disponível' : 'Indisponível' },
        {
            label: 'Qualidade do número',
            value: QUALITY_LABELS[connection.qualityRating ?? ''] ?? 'Não informada',
        },
        {
            label: 'Última verificação',
            value: connection.checkedAt
                ? formatDateTime(connection.checkedAt, { dateStyle: 'short', timeStyle: 'short' })
                : 'Não realizada',
        },
    ];
    return (
        <div className="space-y-5">
            <div className="bg-background/70 rounded-2xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="bg-positive/10 flex size-11 shrink-0 items-center justify-center rounded-2xl">
                            <Smartphone className="text-positive size-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                            <h3 className="font-display text-foreground text-lg font-semibold break-words">
                                {connection.displayName ?? 'WhatsApp da empresa'}
                            </h3>
                            <p className="text-muted-foreground mt-1 text-sm">
                                {connection.phoneNumber ?? 'Número ainda não identificado'}
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge
                            variant={connection.status === 'CONNECTED' ? 'default' : 'secondary'}
                        >
                            {STATUS_LABELS[connection.status]}
                        </Badge>
                        <WhatsAppProviderBadge provider={connection.provider} />
                    </div>
                </div>
                <div
                    className="via-border my-5 h-px bg-linear-to-r from-transparent to-transparent"
                    aria-hidden="true"
                />
                <dl className="grid gap-4 sm:grid-cols-3">
                    {facts.map(({ label, value }) => (
                        <div key={label}>
                            <dt className="text-muted-foreground text-xs">{label}</dt>
                            <dd className="text-foreground mt-1 text-sm font-medium">{value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
            {connection.blockers.length > 0 && (
                <div className="bg-background/70 space-y-2 rounded-2xl p-4" role="status">
                    {connection.blockers.map(message => (
                        <p key={message} className="text-muted-foreground text-sm">
                            {message}
                        </p>
                    ))}
                </div>
            )}
            <p className="text-muted-foreground flex items-start gap-2 text-xs leading-relaxed">
                <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                {isPreview
                    ? 'Demonstração local: nenhuma mensagem real será enviada.'
                    : 'Este número será usado para convites e notificações do Kontal. As demais notificações respeitam as preferências de quem recebe.'}
            </p>
            {canManage && (
                <div className="flex flex-wrap justify-end gap-3">
                    <Button
                        type="button"
                        variant="cancel"
                        size="action"
                        disabled={pending}
                        onClick={onRefresh}
                    >
                        <RefreshCw className="size-4" aria-hidden="true" />
                        Atualizar conexão
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        size="action"
                        className="rounded-2xl font-semibold"
                        disabled={pending}
                        onClick={() => setConfirm(true)}
                    >
                        <Trash2 className="size-4" aria-hidden="true" />
                        Desconectar
                    </Button>
                </div>
            )}
            <ConfirmationDialog
                open={confirm}
                onOpenChange={setConfirm}
                title="Desconectar WhatsApp?"
                description={
                    isPreview
                        ? 'Isso altera somente a prévia local.'
                        : 'Os disparos desta empresa ficarão indisponíveis até uma nova conexão.'
                }
                confirmLabel="Desconectar"
                variant="destructive"
                onConfirm={onDisconnect}
            />
        </div>
    );
}
