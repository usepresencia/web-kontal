import { afterEach, describe, expect, it, vi } from 'vitest';
import { isReminderCompatible, loadDevReminderTemplates } from './reminder-dev-templates';

afterEach(() => vi.unstubAllEnvs());

const base = {
    id: '1',
    name: 't',
    language: 'pt_BR',
    category: 'UTILITY',
    status: 'APPROVED',
    bodyText: '{{1}} {{2}} {{3}} {{4}}',
    headerFormat: null,
    headerText: null,
    footerText: null,
    buttons: [],
};

describe('isReminderCompatible', () => {
    it('aceita utilidade aprovada ou pronta com quatro variáveis em sequência', () => {
        expect(isReminderCompatible(base)).toBe(true);
        expect(isReminderCompatible({ ...base, status: 'READY' })).toBe(true);
    });
    it.each([
        ['três variáveis', { bodyText: '{{1}} {{2}} {{3}}' }],
        ['variáveis fora de ordem', { bodyText: '{{1}} {{2}} {{4}} {{5}}' }],
        ['marketing', { category: 'MARKETING' }],
        ['pendente', { status: 'PENDING' }],
        ['variável no cabeçalho', { headerText: 'Olá {{1}}' }],
    ])('recusa: %s', (_name, overrides) => {
        expect(isReminderCompatible({ ...base, ...overrides })).toBe(false);
    });
});

describe('loadDevReminderTemplates', () => {
    it('fora do desenvolvimento não devolve nada', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        expect(await loadDevReminderTemplates()).toEqual([]);
    });
    it('na simulação lista os templates compatíveis do WhatsApp de desenvolvimento', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        const names = (await loadDevReminderTemplates()).map(t => t.name);
        expect(names).toContain('lembrete_vencimento');
        expect(names).toContain('aviso_atraso');
        expect(names).not.toContain('solicitar_informacao');
        expect(names).not.toContain('notificacao_contabil');
    });
});
