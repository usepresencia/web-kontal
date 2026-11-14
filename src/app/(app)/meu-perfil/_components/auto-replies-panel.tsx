'use client';

import { loadAutoRepliesAction, saveAutoReplyAction } from '@/actions/whatsapp-auto-replies';
import { Button } from '@/lib/_components/ui/button';
import { notify } from '@/lib/_utils/notify';
import type { AutoReply, AutoReplyKind } from '@/lib/api/schemas/whatsapp-auto-reply';
import { useEffect, useState } from 'react';

const TITLES: Record<AutoReplyKind, { title: string; hint: string }> = {
    ACCEPTED: {
        title: 'Quando o cliente aceita',
        hint: 'Enviada logo depois do toque em "Aceito". O botão permite parar os lembretes.',
    },
    REFUSED: {
        title: 'Quando o cliente recusa ou para',
        hint: 'Enviada depois de "Não quero" ou "Parar lembretes". O botão permite voltar a receber.',
    },
};

function AutoReplyCard({ reply }: { reply: AutoReply }) {
    const [text, setText] = useState(reply.text);
    const [button, setButton] = useState(reply.button);
    const [saved, setSaved] = useState(reply);
    const [pending, setPending] = useState(false);
    const changed = text !== saved.text || button !== saved.button;

    const save = async () => {
        setPending(true);
        const result = await saveAutoReplyAction(reply.kind, { text, button });
        setPending(false);
        if (result.ok) {
            setSaved({ ...reply, text, button });
            notify('success', 'Resposta salva.');
        } else notify('error', result.message);
    };

    return (
        <section
            aria-label={TITLES[reply.kind].title}
            className="bg-background space-y-3 rounded-2xl p-4"
        >
            <div>
                <h4 className="font-display text-sm font-semibold">{TITLES[reply.kind].title}</h4>
                <p className="text-muted-foreground mt-0.5 text-xs">{TITLES[reply.kind].hint}</p>
            </div>
            <label className="block space-y-1">
                <span className="text-muted-foreground block pl-1 text-xs font-medium">
                    Mensagem
                </span>
                <textarea
                    value={text}
                    maxLength={1024}
                    rows={3}
                    onChange={event => setText(event.target.value)}
                    className="bg-card focus-visible:ring-ring w-full rounded-2xl px-4 py-3 text-sm outline-none focus-visible:ring-2"
                />
            </label>
            <label className="block space-y-1">
                <span className="text-muted-foreground block pl-1 text-xs font-medium">Botão</span>
                <input
                    value={button}
                    maxLength={20}
                    onChange={event => setButton(event.target.value)}
                    className="bg-card focus-visible:ring-ring h-10 w-full rounded-full px-4 text-sm outline-none focus-visible:ring-2"
                />
            </label>
            <div className="flex items-center justify-between gap-3">
                <p className="text-muted-foreground text-xs">
                    Use {'{{nome}}'} e {'{{empresa}}'} para preencher os dados do cliente.
                </p>
                <Button
                    type="button"
                    size="action"
                    disabled={!changed || pending}
                    onClick={() => void save()}
                >
                    Salvar
                </Button>
            </div>
        </section>
    );
}

/** Respostas automáticas ao consentimento do cliente, editáveis pelo dono. */
export function AutoRepliesPanel() {
    const [replies, setReplies] = useState<AutoReply[] | null>(null);

    useEffect(() => {
        loadAutoRepliesAction()
            .then(setReplies)
            .catch(() => notify('error', 'Não foi possível carregar as respostas.'));
    }, []);

    if (!replies)
        return <p className="text-muted-foreground py-6 text-sm">Carregando respostas…</p>;
    return (
        <div className="space-y-4 pt-5">
            <p className="text-muted-foreground text-sm">
                Mensagens enviadas na hora em que o cliente responde ao pedido de consentimento.
            </p>
            {replies.map(reply => (
                <AutoReplyCard key={reply.kind} reply={reply} />
            ))}
        </div>
    );
}
