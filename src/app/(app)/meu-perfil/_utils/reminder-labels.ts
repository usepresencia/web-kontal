import type {
    EventKind,
    ReminderDeliveryStatus,
    ReminderKind,
    ReminderRule,
    ReminderTiming,
} from '@/lib/api/schemas/reminder';

const dias = (days: number) => `${days} ${days === 1 ? 'dia' : 'dias'}`;

/** Lê a regra como uma frase, sem número negativo. */
export function ruleLabel(rule: { timing: ReminderTiming; days: number }): string {
    if (rule.timing === 'ON_DUE') return 'No dia do vencimento';
    return rule.timing === 'BEFORE'
        ? `${dias(rule.days)} antes do vencimento`
        : `${dias(rule.days)} após o vencimento`;
}

export function ruleSummary(rule: Pick<ReminderRule, 'isActive'>): string {
    return rule.isActive ? 'Ativa' : 'Desligada';
}

const STATUS_LABELS: Record<ReminderDeliveryStatus, string> = {
    SENT: 'Enviado',
    SCHEDULED: 'Agendado',
    CANCELLED: 'Cancelado: o título mudou',
    NO_CHANNEL: 'Sem canal',
    FAILED: 'Falhou',
};

export function deliveryStatusLabel(status: ReminderDeliveryStatus): string {
    return STATUS_LABELS[status];
}

const EVENT_LABELS: Record<ReminderKind, Record<EventKind, string>> = {
    PAYABLE: { CREATED: 'Nova conta a pagar criada', SETTLED: 'Pagamento realizado' },
    RECEIVABLE: { CREATED: 'Nova conta a receber criada', SETTLED: 'Recebimento confirmado' },
};
const EVENT_HINTS: Record<ReminderKind, Record<EventKind, string>> = {
    PAYABLE: {
        CREATED: 'Quando uma conta a pagar é cadastrada',
        SETTLED: 'Quando um pagamento é registrado',
    },
    RECEIVABLE: {
        CREATED: 'Avisa o cliente de que há uma cobrança',
        SETTLED: 'Confirma ao cliente que o pagamento foi recebido',
    },
};

export function eventLabel(kind: ReminderKind, event: EventKind): string {
    return EVENT_LABELS[kind][event];
}

export function eventHint(kind: ReminderKind, event: EventKind): string {
    return EVENT_HINTS[kind][event];
}
