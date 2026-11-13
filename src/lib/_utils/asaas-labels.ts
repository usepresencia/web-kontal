import type { AsaasMethod, Charge } from '@/lib/api/schemas/asaas';

export const ASAAS_METHODS: AsaasMethod[] = ['PIX', 'BOLETO', 'CREDIT_CARD'];

export const ASAAS_METHOD_LABELS: Record<AsaasMethod, string> = {
    PIX: 'PIX',
    BOLETO: 'Boleto',
    CREDIT_CARD: 'Cartão de crédito',
};

export const CHARGE_STATUS_LABELS: Record<Charge['status'], string> = {
    PENDING: 'Aguardando pagamento',
    CONFIRMED: 'Pagamento confirmado',
    RECEIVED: 'Recebida',
    OVERDUE: 'Vencida',
    CANCELLED: 'Cancelada',
};

export const PENDING_REASON_LABELS = {
    MISSING_ROLE: 'Falta uma conta no histórico padrão',
    PERIOD_CLOSED: 'Período contábil fechado',
    TITLE_NOT_OPEN: 'Título já baixado',
    OTHER: 'Conferir no Asaas',
} as const;

/** Papéis do histórico padrão que o Asaas pode exigir, em linguagem do dono. */
export const ROLE_LABELS: Record<string, string> = {
    interestIncome: 'juros recebidos',
    discountGranted: 'descontos concedidos',
};
