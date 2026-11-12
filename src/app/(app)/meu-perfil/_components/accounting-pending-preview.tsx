import type { WhatsAppConnection } from '@/lib/api/schemas/whatsapp';
import { CircleHelp, FileText, Tags } from 'lucide-react';
import type { WhatsAppConversationTransport } from '../_utils/whatsapp-conversation-transport';
import { RequestInformationButton, type InformationRequest } from './request-information-dialog';

const RECIPIENT = { name: 'Responsável financeiro (exemplo)', phone: '(11) 90000-0001' };

const ITEMS = [
    {
        icon: CircleHelp,
        title: 'Identificar um pagamento',
        detail: 'Pix de R$ 350,00 · Origem ou destino não informado',
        status: 'Aguardando contexto',
    },
    {
        icon: FileText,
        title: 'Reunir comprovante',
        detail: 'Transferência de R$ 1.200,00 · Documento ainda não recebido',
        status: 'Aguardando documento',
    },
    {
        icon: Tags,
        title: 'Esclarecer a finalidade',
        detail: 'Pagamento a fornecedor · Categoria a confirmar',
        status: 'Aguardando confirmação',
    },
];

/** Exemplos contábeis locais: não dispara mensagens nem altera lançamentos. */
export function AccountingPendingPreview({
    connections,
    transport,
}: {
    connections: () => Promise<WhatsAppConnection[]>;
    transport: WhatsAppConversationTransport;
}) {
    return (
        <section aria-label="Pendências contábeis" className="bg-background/40 rounded-2xl p-5">
            <h4 className="font-display text-foreground text-base font-semibold">
                Pendências a esclarecer
            </h4>
            <p className="text-muted-foreground mt-1 text-xs">
                Exemplos de lançamentos que precisam de contexto ou comprovante.
            </p>
            <ul className="mt-4 space-y-3">
                {ITEMS.map(({ icon: Icon, title, detail, status }) => (
                    <li
                        key={title}
                        className="bg-card flex flex-wrap items-start gap-3 rounded-2xl p-4 shadow-sm"
                    >
                        <span className="bg-primary/10 flex size-9 shrink-0 items-center justify-center rounded-xl">
                            <Icon className="text-primary size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="text-foreground text-sm font-medium">{title}</p>
                            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                                {detail}
                            </p>
                            <span className="bg-primary/10 text-primary mt-2 inline-flex rounded-full px-2 py-1 text-[11px]">
                                {status}
                            </span>
                        </div>
                        <RequestInformationButton
                            request={
                                { recipient: RECIPIENT, title, detail } satisfies InformationRequest
                            }
                            connections={connections}
                            transport={transport}
                        />
                    </li>
                ))}
            </ul>
        </section>
    );
}
