import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { revalidatePath } from 'next/cache';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { disconnectWhatsAppAction, startEvolutionAction } from './whatsapp';
import { loadWhatsAppTemplatesAction } from './whatsapp-templates';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
    unstable_rethrow: (error: unknown) => {
        if (error instanceof Error && error.message === 'NEXT_REDIRECT') throw error;
    },
}));
const id = '11111111-1111-4111-8111-111111111111';
beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.unstubAllEnvs());
it.each([500, 502, 503])(
    'converte erro %s da conexão em resposta segura para toast',
    async status => {
        vi.mocked(apiFetch).mockRejectedValue(
            new ApiError(status, 'WHATSAPP_PROVIDER_ERROR', 'detalhe confidencial'),
        );
        expect(await startEvolutionAction()).toMatchObject({
            ok: false,
            message: 'Não foi possível concluir a operação no WhatsApp. Tente novamente.',
        });
    },
);
it('não anuncia desconexão nem revalida a tela se o provedor falhar', async () => {
    vi.mocked(apiFetch).mockRejectedValue(new ApiError(503, 'WHATSAPP_PROVIDER_ERROR', 'upstream'));
    expect((await disconnectWhatsAppAction(id)).ok).toBe(false);
    expect(revalidatePath).not.toHaveBeenCalled();
});
it('revalida o perfil somente quando desconectar conclui', async () => {
    vi.mocked(apiFetch).mockResolvedValue(undefined);
    expect((await disconnectWhatsAppAction(id)).ok).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith('/meu-perfil');
});
it('mantém mensagem de permissão e preserva redirecionamento de sessão', async () => {
    vi.mocked(apiFetch).mockRejectedValueOnce(new ApiError(403, 'FORBIDDEN', 'Sem permissão'));
    expect(await startEvolutionAction()).toMatchObject({ ok: false, message: 'Sem permissão' });
    vi.mocked(apiFetch).mockRejectedValueOnce(new Error('NEXT_REDIRECT'));
    await expect(startEvolutionAction()).rejects.toThrow('NEXT_REDIRECT');
});
it('recusa identificadores inválidos sem chamar a api', async () => {
    expect((await disconnectWhatsAppAction('../outro')).ok).toBe(false);
    expect(apiFetch).not.toHaveBeenCalled();
});
it('valida os filtros de templates antes de consultar a api', async () => {
    expect(
        await loadWhatsAppTemplatesAction({ page: 0, pageSize: 10, search: '', status: 'ALL' }),
    ).toMatchObject({ ok: false });
    expect(apiFetch).not.toHaveBeenCalled();
    vi.mocked(apiFetch).mockResolvedValue({ items: [] });
    await loadWhatsAppTemplatesAction({ page: 2, pageSize: 10, search: 'aviso', status: 'READY' });
    expect(vi.mocked(apiFetch).mock.calls[0][0]).toBe(
        '/company/whatsapp/templates?page=2&pageSize=10&search=aviso&status=READY',
    );
});
it('bloqueia as chamadas reais ao WhatsApp no desenvolvimento', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    expect(await startEvolutionAction()).toMatchObject({
        ok: false,
        message: expect.stringContaining('simulação'),
    });
    expect(apiFetch).not.toHaveBeenCalled();
});
