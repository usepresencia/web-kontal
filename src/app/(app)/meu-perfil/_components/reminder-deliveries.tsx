'use client';

import { loadReminderDeliveriesAction } from '@/actions/reminders';
import { Pagination } from '@/lib/_components/pagination';
import { cn } from '@/lib/_utils/cn';
import { formatDateTime } from '@/lib/_utils/dates';
import { notify } from '@/lib/_utils/notify';
import type {
    ReminderDeliveriesPage,
    ReminderDelivery,
    ReminderDeliveryStatus,
} from '@/lib/api/schemas/reminder';
import { useRef, useState } from 'react';
import { deliveryStatusLabel, ruleLabel } from '../_utils/reminder-labels';

/** Rótulo do envio: o da API ou, em APIs anteriores, montado a partir do lembrete. */
function deliveryLabel(item: ReminderDelivery): string {
    if (item.label) return item.label;
    const kind = item.kind === 'PAYABLE' ? 'Conta a pagar' : 'Conta a receber';
    return item.timing && item.days !== null
        ? `${kind} · ${ruleLabel({ timing: item.timing, days: item.days })}`
        : kind;
}

const FILTERS: { label: string; status: ReminderDeliveryStatus | null }[] = [
    { label: 'Todos', status: null },
    { label: 'Enviados', status: 'SENT' },
    { label: 'Agendados', status: 'SCHEDULED' },
    { label: 'Sem canal', status: 'NO_CHANNEL' },
    { label: 'Falhou', status: 'FAILED' },
];
const STATUS_STYLE: Record<ReminderDeliveryStatus, string> = {
    SENT: 'bg-positive/20 text-foreground',
    SCHEDULED: 'bg-warning/20 text-foreground',
    CANCELLED: 'bg-muted text-muted-foreground',
    NO_CHANNEL: 'bg-muted text-muted-foreground',
    FAILED: 'bg-destructive/15 text-destructive',
};
const CHANNEL_LABEL = { EMAIL: 'E-mail', WHATSAPP: 'WhatsApp' } as const;

/** Histórico dos lembretes enviados, com filtro por estado e paginação no servidor. */
export function ReminderDeliveries({ initial }: { initial: ReminderDeliveriesPage }) {
    const [data, setData] = useState(initial);
    const [status, setStatus] = useState<ReminderDeliveryStatus | null>(null);
    const request = useRef(0);

    const load = async (nextStatus: ReminderDeliveryStatus | null, page: number) => {
        const id = ++request.current;
        setStatus(nextStatus);
        try {
            const result = await loadReminderDeliveriesAction(nextStatus, page);
            if (id === request.current) setData(result);
        } catch {
            notify('error', 'Não foi possível carregar os envios.');
        }
    };

    return (
        <section
            aria-label="Envios recentes"
            className="bg-card flex flex-col gap-4 rounded-2xl p-5 shadow-sm"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h3 className="font-display text-base font-semibold">Envios recentes</h3>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                        Um envio por título, regra e canal.
                    </p>
                </div>
                <div role="group" aria-label="Filtrar envios" className="flex flex-wrap gap-1.5">
                    {FILTERS.map(filter => (
                        <button
                            key={filter.label}
                            type="button"
                            aria-pressed={status === filter.status}
                            onClick={() => void load(filter.status, 1)}
                            className={cn(
                                'focus-visible:ring-ring rounded-full px-3.5 py-1.5 text-sm font-semibold outline-none focus-visible:ring-2',
                                status === filter.status
                                    ? 'bg-primary text-card'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>
            </div>
            {data.items.length === 0 ? (
                <p className="text-muted-foreground py-6 text-center text-sm">
                    Nenhum envio neste filtro.
                </p>
            ) : (
                <ul className="divide-border/60 divide-y">
                    {data.items.map(item => (
                        <li
                            key={item.id}
                            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto_auto]"
                        >
                            <div className="min-w-0">
                                <b className="block truncate text-sm">
                                    {item.titleDescription ??
                                        (item.kind ? 'Título removido' : deliveryLabel(item))}
                                </b>
                                {item.kind && (
                                    <span className="text-muted-foreground block truncate text-xs">
                                        {deliveryLabel(item)}
                                    </span>
                                )}
                            </div>
                            <div className="min-w-0">
                                <span className="block truncate text-sm">
                                    {item.recipientLabel}
                                </span>
                                <span className="text-muted-foreground block truncate text-xs">
                                    {formatDateTime(item.at)}
                                </span>
                            </div>
                            <span className="bg-background rounded-lg px-2 py-0.5 text-[11px] font-bold">
                                {CHANNEL_LABEL[item.channel]}
                            </span>
                            <span
                                className={cn(
                                    'rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap',
                                    STATUS_STYLE[item.status],
                                )}
                            >
                                {deliveryStatusLabel(item.status)}
                            </span>
                            {item.failureReason && (
                                <p className="text-negative col-span-full text-xs">
                                    {item.failureReason}
                                </p>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            <Pagination
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                onPageChange={next => void load(status, next)}
            />
        </section>
    );
}
