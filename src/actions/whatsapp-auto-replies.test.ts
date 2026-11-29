import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAutoRepliesAction, saveAutoReplyAction } from './whatsapp-auto-replies';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

beforeEach(() => vi.clearAllMocks());

describe('loadAutoRepliesAction', () => {
    it('lê as respostas da empresa', async () => {
        vi.mocked(apiFetch).mockResolvedValue([]);
        await loadAutoRepliesAction();
        expect(apiFetch).toHaveBeenCalledWith('/company/whatsapp/auto-replies', expect.anything());
    });
});

describe('saveAutoReplyAction', () => {
    it('grava a resposta do tipo informado', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        expect(
            await saveAutoReplyAction('ACCEPTED', { text: 'Valeu, {{nome}}!', button: 'Parar' }),
        ).toEqual({ ok: true });
        expect(apiFetch).toHaveBeenCalledWith(
            '/company/whatsapp/auto-replies/ACCEPTED',
            expect.anything(),
            { method: 'PUT', body: { text: 'Valeu, {{nome}}!', button: 'Parar' } },
        );
    });
    it.each([
        ['tipo desconhecido', 'OUTRO', { text: 'a', button: 'b' }],
        ['texto vazio', 'ACCEPTED', { text: ' ', button: 'b' }],
        ['botão com mais de 20 caracteres', 'ACCEPTED', { text: 'a', button: 'x'.repeat(21) }],
    ])('recusa sem chamar a API: %s', async (_n, kind, reply) => {
        const result = await saveAutoReplyAction(kind as never, reply);
        expect(result.ok).toBe(false);
        expect(apiFetch).not.toHaveBeenCalled();
    });
    it('mostra o erro da API', async () => {
        vi.mocked(apiFetch).mockRejectedValue(
            new ApiError(400, 'VALIDATION_ERROR', 'A variável {{cpf}} não existe.', {}),
        );
        expect(await saveAutoReplyAction('REFUSED', { text: 'Oi {{cpf}}', button: 'Ok' })).toEqual({
            ok: false,
            message: 'A variável {{cpf}} não existe.',
        });
    });
});
