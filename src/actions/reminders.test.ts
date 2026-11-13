import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    deleteReminderRuleAction,
    loadReminderDeliveriesAction,
    loadReminderTemplatesAction,
    saveReminderRuleAction,
} from './reminders';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const id = '11111111-1111-4111-8111-111111111111';
beforeEach(() => vi.clearAllMocks());

describe('saveReminderRuleAction', () => {
    it('cria uma regra nova', async () => {
        vi.mocked(apiFetch).mockResolvedValue({});
        const result = await saveReminderRuleAction({
            kind: 'PAYABLE',
            timing: 'BEFORE',
            days: 3,
        });
        expect(result).toEqual({ ok: true });
        expect(apiFetch).toHaveBeenCalledWith('/company/reminder-rules', expect.anything(), {
            method: 'POST',
            body: { kind: 'PAYABLE', timing: 'BEFORE', days: 3 },
        });
        expect(revalidatePath).toHaveBeenCalledWith('/meu-perfil');
    });
    it('atualiza uma regra existente, sem reenviar o tipo', async () => {
        vi.mocked(apiFetch).mockResolvedValue({});
        await saveReminderRuleAction({ id, timing: 'ON_DUE', days: 0, isActive: false });
        expect(apiFetch).toHaveBeenCalledWith(`/company/reminder-rules/${id}`, expect.anything(), {
            method: 'PATCH',
            body: { timing: 'ON_DUE', days: 0, isActive: false },
        });
    });
    it.each([
        ['dias fora do limite', { kind: 'PAYABLE', timing: 'BEFORE', days: 31 }],
        ['antes sem dias', { kind: 'PAYABLE', timing: 'BEFORE', days: 0 }],
        ['no dia com dias', { kind: 'PAYABLE', timing: 'ON_DUE', days: 2 }],
        ['id malformado', { id: '../x', isActive: true }],
    ])('recusa sem chamar a API: %s', async (_name, input) => {
        const result = await saveReminderRuleAction(input as never);
        expect(result.ok).toBe(false);
        expect(apiFetch).not.toHaveBeenCalled();
    });
    it('devolve a mensagem de erro da API', async () => {
        vi.mocked(apiFetch).mockRejectedValue(
            new ApiError(409, 'CONFLICT', 'Já existe uma regra com esse momento.', {}),
        );
        expect(
            await saveReminderRuleAction({ kind: 'PAYABLE', timing: 'BEFORE', days: 3 }),
        ).toEqual({ ok: false, message: 'Já existe uma regra com esse momento.' });
    });
});

describe('deleteReminderRuleAction', () => {
    it('remove pela API e atualiza o perfil', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        expect(await deleteReminderRuleAction(id)).toEqual({ ok: true });
        expect(apiFetch).toHaveBeenCalledWith(`/company/reminder-rules/${id}`, expect.anything(), {
            method: 'DELETE',
        });
    });
    it('não envia ids malformados', async () => {
        expect((await deleteReminderRuleAction('../outro')).ok).toBe(false);
        expect(apiFetch).not.toHaveBeenCalled();
    });
});

describe('loadReminderDeliveriesAction', () => {
    it('pede a página com o filtro de status', async () => {
        vi.mocked(apiFetch).mockResolvedValue({ items: [], page: 2, pageSize: 10, total: 0 });
        await loadReminderDeliveriesAction('SENT', 2);
        expect(apiFetch).toHaveBeenCalledWith(
            '/company/reminder-deliveries?page=2&pageSize=10&status=SENT',
            expect.anything(),
        );
    });
    it('sem filtro não envia status', async () => {
        vi.mocked(apiFetch).mockResolvedValue({ items: [], page: 1, pageSize: 10, total: 0 });
        await loadReminderDeliveriesAction(null, 1);
        expect(apiFetch).toHaveBeenCalledWith(
            '/company/reminder-deliveries?page=1&pageSize=10',
            expect.anything(),
        );
    });
});

describe('template da regra', () => {
    it('grava o template escolhido e permite limpar', async () => {
        vi.mocked(apiFetch).mockResolvedValue({});
        await saveReminderRuleAction({ id, templateId: 'tpl-1' });
        expect(apiFetch).toHaveBeenLastCalledWith(
            `/company/reminder-rules/${id}`,
            expect.anything(),
            { method: 'PATCH', body: { templateId: 'tpl-1' } },
        );
        await saveReminderRuleAction({ id, templateId: null });
        expect(apiFetch).toHaveBeenLastCalledWith(
            `/company/reminder-rules/${id}`,
            expect.anything(),
            { method: 'PATCH', body: { templateId: null } },
        );
    });
    it('lista os templates compatíveis com o momento', async () => {
        vi.mocked(apiFetch).mockResolvedValue([]);
        await loadReminderTemplatesAction('AFTER');
        expect(apiFetch).toHaveBeenCalledWith(
            '/company/reminder-rules/templates?timing=AFTER',
            expect.anything(),
        );
    });
});
