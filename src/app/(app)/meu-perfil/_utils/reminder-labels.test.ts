import { describe, expect, it } from 'vitest';
import { deliveryStatusLabel, ruleLabel, ruleSummary } from './reminder-labels';

describe('ruleLabel', () => {
    it('lê a regra como uma frase, sem número negativo', () => {
        expect(ruleLabel({ timing: 'BEFORE', days: 3 })).toBe('3 dias antes do vencimento');
        expect(ruleLabel({ timing: 'ON_DUE', days: 0 })).toBe('No dia do vencimento');
        expect(ruleLabel({ timing: 'AFTER', days: 2 })).toBe('2 dias após o vencimento');
    });
    it('usa o singular para um dia', () => {
        expect(ruleLabel({ timing: 'BEFORE', days: 1 })).toBe('1 dia antes do vencimento');
        expect(ruleLabel({ timing: 'AFTER', days: 1 })).toBe('1 dia após o vencimento');
    });
});

describe('ruleSummary', () => {
    it('informa se a regra está ativa', () => {
        expect(ruleSummary({ isActive: true })).toBe('Ativa');
        expect(ruleSummary({ isActive: false })).toBe('Desligada');
    });
});

describe('deliveryStatusLabel', () => {
    it.each([
        ['SENT', 'Enviado'],
        ['SCHEDULED', 'Agendado'],
        ['CANCELLED', 'Cancelado: o título mudou'],
        ['NO_CHANNEL', 'Sem canal'],
        ['FAILED', 'Falhou'],
    ] as const)('%s → %s', (status, label) => {
        expect(deliveryStatusLabel(status)).toBe(label);
    });
});
