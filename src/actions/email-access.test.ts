import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const { createSessionAction, switchCompanyAction } = vi.hoisted(() => ({
    createSessionAction: vi.fn(),
    switchCompanyAction: vi.fn(),
}));
vi.mock('@/actions/session', () => ({ createSessionAction, switchCompanyAction }));
vi.mock('@/lib/config/env', () => ({ kontalApiUrl: () => 'https://api.kontal.test' }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
const { startEmailSessionAction } = await import('./email-access');
const token = 'a'.repeat(43);
const companyId = 'a7af164c-b96e-4f90-80d5-ec1362640a36';
const path = '/meu-perfil?secao=notificacoes&painel=preferencias';
const fetchMock = vi.fn();
beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('fetch', fetchMock);
    createSessionAction.mockResolvedValue({ ok: true });
    switchCompanyAction.mockResolvedValue({ ok: true });
    fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({ idToken: 'id-token', companyId, path }),
    });
});
it('abre a sessão e ativa a empresa antes de retornar o painel de preferências', async () => {
    expect(await startEmailSessionAction(token)).toEqual({ ok: true, path });
    expect(createSessionAction).toHaveBeenCalledWith('id-token');
    expect(switchCompanyAction).toHaveBeenCalledWith(companyId);
    expect(fetchMock).toHaveBeenCalledWith(
        'https://api.kontal.test/public/email-access/session',
        expect.objectContaining({
            method: 'POST',
            body: JSON.stringify({ token }),
            cache: 'no-store',
        }),
    );
});
it('não chama o backend para um token inválido', async () => {
    expect((await startEmailSessionAction('invalid')).ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
});
it('recusa token expirado sem abrir sessão', async () => {
    fetchMock.mockResolvedValue({ ok: false });
    expect((await startEmailSessionAction(token)).ok).toBe(false);
    expect(createSessionAction).not.toHaveBeenCalled();
});
it('recusa destinos externos sem abrir sessão', async () => {
    fetchMock.mockResolvedValue({
        ok: true,
        json: async () => ({ idToken: 'id-token', companyId, path: '//evil.test' }),
    });
    expect((await startEmailSessionAction(token)).ok).toBe(false);
    expect(createSessionAction).not.toHaveBeenCalled();
});
it('não redireciona quando o usuário perdeu acesso à empresa', async () => {
    switchCompanyAction.mockResolvedValue({ ok: false });
    expect((await startEmailSessionAction(token)).ok).toBe(false);
});
