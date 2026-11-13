import type {
    ReminderDeliveryStatus,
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
