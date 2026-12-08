import type { BankMovement, PendingReason } from '@/lib/api/schemas/bank-movement';

/** Por que o Kontal não resolveu a movimentação sozinho, em português. */
export const REASON_LABELS: Record<PendingReason, string> = {
    UNSUPPORTED_KIND: 'Tipo de movimentação que o Kontal não trata sozinho',
    PAYER_UNKNOWN: 'Pagador não encontrado no cadastro',
    NO_MATCH: 'Nenhum título em aberto com esse valor',
    AMBIGUOUS: 'Mais de um título ou transferência possível',
    PERIOD_CLOSED: 'O período contábil está fechado',
    SETTLEMENT_BLOCKED: 'A baixa foi recusada',
    NO_DEFAULT_PRESET: 'O cadastro não tem histórico padrão',
    FEE_ACCOUNT_MISSING: 'A conta de tarifas não está configurada',
    TRANSFER_ACCOUNT_NEEDED: 'Transferência: escolha a conta do outro lado',
    REFUND: 'Estorno ou devolução: decida o que fazer',
};

/** Motivo da pendência; em saída, "pagador" vira "favorecido". Sem motivo devolve null. */
export function reasonLabel(
    reason: BankMovement['pendingReason'],
    direction: BankMovement['direction'],
): string | null {
    if (!reason) return null;
    if (reason === 'PAYER_UNKNOWN' && direction === 'OUT')
        return 'Favorecido não encontrado no cadastro';
    return REASON_LABELS[reason];
}
