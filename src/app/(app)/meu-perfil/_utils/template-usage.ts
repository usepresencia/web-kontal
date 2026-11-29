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
] as const;

export type TemplateUsage = (typeof TEMPLATE_USAGES)[number];

export const TEMPLATE_USAGE_LABELS: Record<TemplateUsage, string> = {
    invitation: 'Convite de usuário',
    notification: 'Notificação contábil',
    consent: 'Pedido de consentimento',
    reminder_due: 'Lembrete de vencimento',
    reminder_overdue: 'Aviso de atraso',
    title_created: 'Título criado',
    title_settled: 'Pagamento confirmado',
    charge: 'Cobrança',
};

/** Indica se o vínculo devolvido pela API é de um uso conhecido. */
export function isTemplateUsage(purpose: string | undefined): purpose is TemplateUsage {
    return (TEMPLATE_USAGES as readonly string[]).includes(purpose ?? '');
}
