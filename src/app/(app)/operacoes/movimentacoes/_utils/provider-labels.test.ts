import { describe, expect, it } from 'vitest';
import { providerLabel } from './provider-labels';

describe('providerLabel', () => {
    it('traduz o código do banco para o nome', () => {
        expect(providerLabel('ASAAS')).toBe('Asaas');
    });

    it('mostra o código de um banco ainda sem nome', () => {
        expect(providerLabel('OUTRO')).toBe('OUTRO');
    });
});
