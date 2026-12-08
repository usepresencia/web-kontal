/** Usos de template que a empresa escolhe no painel, na ordem da lista. */
export const TEMPLATE_USAGES = [
    'invitation',
    'notification',
    'consent',
    'reminder_due',
    'reminder_overdue',
    'title_created',
    'title_settled',
    'charge',
    'member_reminder_due',
    'member_reminder_overdue',
    'member_title_created',
    'member_title_settled',
    'member_movement_pending',
] as const;

export type TemplateUsage = (typeof TEMPLATE_USAGES)[number];

export const TEMPLATE_USAGE_LABELS: Record<TemplateUsage, string> = {
    invitation: 'Convite de usuário',
    notification: 'Notificação contábil',
    consent: 'Pedido de consentimento',
    reminder_due: 'Lembrete de vencimento ao cliente',
    reminder_overdue: 'Aviso de atraso ao cliente',
    title_created: 'Título criado ao cliente',
    title_settled: 'Pagamento confirmado ao cliente',
    charge: 'Cobrança',
    member_reminder_due: 'Lembrete de vencimento ao membro',
    member_reminder_overdue: 'Aviso de atraso ao membro',
    member_title_created: 'Título criado ao membro',
    member_title_settled: 'Pagamento confirmado ao membro',
    member_movement_pending: 'Movimentação do banco pendente ao membro',
};

/** Indica se o vínculo devolvido pela API é de um uso conhecido. */
export function isTemplateUsage(purpose: string | undefined): purpose is TemplateUsage {
    return (TEMPLATE_USAGES as readonly string[]).includes(purpose ?? '');
}
