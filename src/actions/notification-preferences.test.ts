import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveNotificationPreferencesAction } from './notifications';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const preferences = [
    { type: 'INFO', inApp: true, email: false, whatsapp: false },
    { type: 'INVITATION_RECEIVED', inApp: true, email: true, whatsapp: false },
    { type: 'INVITATION_ACCEPTED', inApp: true, email: false, whatsapp: true },
    { type: 'PAYABLE_DUE', inApp: true, email: true, whatsapp: false },
    { type: 'PAYABLE_OVERDUE', inApp: true, email: true, whatsapp: false },
    { type: 'PAYABLE_CREATED', inApp: true, email: true, whatsapp: false },
    { type: 'PAYABLE_PAID', inApp: true, email: true, whatsapp: false },
];
const form = (value: unknown) => {
    const data = new FormData();
    data.set('preferences', typeof value === 'string' ? value : JSON.stringify(value));
    return data;
};
beforeEach(() => vi.clearAllMocks());

describe('saveNotificationPreferencesAction', () => {
    it('grava as preferências e atualiza o perfil', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        expect(await saveNotificationPreferencesAction({ ok: false }, form(preferences))).toEqual({
            ok: true,
            message: 'Preferências atualizadas.',
        });
        expect(apiFetch).toHaveBeenCalledWith('/notifications/preferences', expect.anything(), {
            method: 'PUT',
            body: { preferences },
        });
        expect(revalidatePath).toHaveBeenCalledWith('/meu-perfil');
    });
    it.each([
        ['JSON inválido', '{'],
        ['quantidade errada', [preferences[0]]],
        ['tipo repetido', [preferences[0], preferences[0], preferences[1]]],
        ['campo desconhecido', preferences.map(item => ({ ...item, push: true }))],
        ['texto grande demais', 'x'.repeat(4001)],
    ])('recusa %s sem chamar a api', async (_name, value) => {
        expect(await saveNotificationPreferencesAction({ ok: false }, form(value))).toEqual({
            ok: false,
            message: 'Preferências inválidas.',
        });
        expect(apiFetch).not.toHaveBeenCalled();
    });
    it('recusa quando o campo não foi enviado', async () => {
        expect((await saveNotificationPreferencesAction({ ok: false }, new FormData())).ok).toBe(
            false,
        );
    });
    it('devolve o erro da api sem atualizar o perfil', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(403, 'FORBIDDEN', 'Sem permissão'));
        expect(
            await saveNotificationPreferencesAction({ ok: false }, form(preferences)),
        ).toMatchObject({ ok: false, message: 'Sem permissão' });
        expect(revalidatePath).not.toHaveBeenCalled();
    });
});
