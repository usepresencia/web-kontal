import { pendingReasonSchema } from '@/lib/api/schemas/bank-movement';
import { describe, expect, it } from 'vitest';
import { REASON_LABELS, reasonLabel } from './reason-labels';

describe('reasonLabel', () => {
    it('todo motivo da API tem texto em português, sem código cru', () => {
        for (const reason of pendingReasonSchema.options) {
            expect(REASON_LABELS[reason]).toBeTruthy();
            expect(REASON_LABELS[reason]).not.toMatch(/^[A-Z_]+$/);
        }
    });

    it('saída com pagador desconhecido fala em favorecido', () => {
        expect(reasonLabel('PAYER_UNKNOWN', 'OUT')).toBe('Favorecido não encontrado no cadastro');
        expect(reasonLabel('PAYER_UNKNOWN', 'IN')).toBe('Pagador não encontrado no cadastro');
    });

    it('sem motivo devolve null', () => {
        expect(reasonLabel(null, 'IN')).toBeNull();
    });
});
