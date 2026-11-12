'use client';

import { loadInvitationTemplateStatusAction } from '@/actions/invitations';
import type { InvitationTemplateStatus } from '@/lib/api/schemas/invitation';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { useEffect, useState } from 'react';

type Loaded = { status: InvitationTemplateStatus } | { error: string };

/** Texto e tom da validação do template de convite conforme a situação devolvida pela api. */
function describe(status: InvitationTemplateStatus): {
    tone: 'ok' | 'info' | 'error';
    text: string;
    name?: string;
} {
    if (status.state === 'READY')
        return { tone: 'ok', text: 'Template de convite:', name: status.templateName };
    if (status.state === 'NO_TEMPLATE' && status.canSend)
        return {
            tone: 'info',
            text: 'Nenhum template de convite escolhido: será enviada a mensagem de texto padrão.',
        };
    if (status.state === 'NO_TEMPLATE')
        return {
            tone: 'error',
            text: 'Escolha o template de convite em Meu perfil › WhatsApp › Templates para enviar pela API WhatsApp Business.',
        };
    if (status.state === 'INVALID')
        return {
            tone: 'error',
            text: `O template ${status.templateName ?? 'de convite'} não está aprovado ou compatível. Atualize em Templates.`,
        };
    return {
        tone: 'error',
        text: 'Conecte um número de WhatsApp em Meu perfil › WhatsApp para enviar convites.',
    };
}

/** Valida e mostra qual template de WhatsApp será usado no convite; informa se o envio pode seguir. */
export function InvitationTemplateStatus({
    onReady,
}: {
    onReady: (canSend: boolean | null) => void;
}) {
    const [loaded, setLoaded] = useState<Loaded | null>(null);

    useEffect(() => {
        let active = true;
        void loadInvitationTemplateStatusAction()
            .then(response => {
                if (!active) return;
                setLoaded(
                    response.ok
                        ? { status: response.data }
                        : { error: response.message ?? 'Não foi possível validar o template.' },
                );
                onReady(response.ok ? response.data.canSend : null);
            })
            .catch(() => {
                if (!active) return;
                setLoaded({ error: 'Não foi possível validar o template.' });
                onReady(null);
            });
        return () => {
            active = false;
            onReady(null);
        };
    }, [onReady]);

    if (!loaded)
        return (
            <p role="status" className="text-muted-foreground text-xs">
                Validando o template de WhatsApp…
            </p>
        );
    if ('error' in loaded)
        return (
            <p role="status" className="text-muted-foreground flex items-start gap-2 text-xs">
                <Info className="size-4 shrink-0" aria-hidden="true" />
                {loaded.error}
            </p>
        );
    const { tone, text, name } = describe(loaded.status);
    const Icon = tone === 'ok' ? CircleCheck : tone === 'error' ? CircleAlert : Info;
    return (
        <p
            role={tone === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-2 text-xs ${tone === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}
        >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span>
                {text}
                {name && <strong className="text-foreground ml-1 font-semibold">{name}</strong>}
            </span>
        </p>
    );
}
