import { describe, expect, it } from 'vitest';
import { isTemplateUsage, TEMPLATE_USAGE_LABELS, TEMPLATE_USAGES } from './template-usage';

describe('usos de template', () => {
    it('todo uso tem um rótulo', () => {
        for (const usage of TEMPLATE_USAGES) expect(TEMPLATE_USAGE_LABELS[usage]).toBeTruthy();
    });

    it('reconhece o aviso de movimentação pendente ao membro', () => {
        expect(isTemplateUsage('member_movement_pending')).toBe(true);
        expect(TEMPLATE_USAGE_LABELS.member_movement_pending).toBe(
            'Movimentação do banco pendente ao membro',
        );
    });

    it('não reconhece um uso desconhecido', () => {
        expect(isTemplateUsage('outro_uso')).toBe(false);
        expect(isTemplateUsage(undefined)).toBe(false);
    });
});
