import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    loadPartyConsentAction,
    requestWhatsAppConsentAction,
    savePartyConsentAction,
} from './party-consent';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const id = '11111111-1111-4111-8111-111111111111';
beforeEach(() => vi.clearAllMocks());

describe('loadPartyConsentAction', () => {
    it('lê o consentimento da contraparte', async () => {
        vi.mocked(apiFetch).mockResolvedValue({});
        await loadPartyConsentAction(id);
        expect(apiFetch).toHaveBeenCalledWith(`/parties/${id}/consent`, expect.anything());
    });
    it('não consulta ids malformados', async () => {
        await expect(loadPartyConsentAction('../x')).rejects.toThrow();
        expect(apiFetch).not.toHaveBeenCalled();
    });
});

describe('savePartyConsentAction', () => {
    it('grava os dois canais', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        expect(await savePartyConsentAction(id, { email: true, whatsapp: true })).toEqual({
            ok: true,
        });
        expect(apiFetch).toHaveBeenCalledWith(`/parties/${id}/consent`, expect.anything(), {
            method: 'PUT',
            body: { email: true, whatsapp: true },
        });
        expect(revalidatePath).toHaveBeenCalledWith('/cadastros/clientes-fornecedores');
    });
    it('envia a confirmação ao reativar', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        await savePartyConsentAction(id, { email: true, whatsapp: true, confirmOverride: true });
        expect(apiFetch).toHaveBeenCalledWith(`/parties/${id}/consent`, expect.anything(), {
            method: 'PUT',
            body: { email: true, whatsapp: true, confirmOverride: true },
        });
    });
    it('sinaliza que precisa de confirmação quando a API pede', async () => {
        vi.mocked(apiFetch).mockRejectedValue(
            new ApiError(
                409,
                'CONFLICT',
                'Este cliente optou por não receber. Reativar mesmo assim?',
                {},
            ),
        );
        expect(await savePartyConsentAction(id, { email: true, whatsapp: true })).toEqual({
            ok: false,
            needsConfirmation: true,
            message: 'Este cliente optou por não receber. Reativar mesmo assim?',
        });
    });
    it('devolve a mensagem de outros erros', async () => {
        vi.mocked(apiFetch).mockRejectedValue(
            new ApiError(404, 'NOT_FOUND', 'Cadastro não encontrado.', {}),
        );
        expect(await savePartyConsentAction(id, { email: true, whatsapp: false })).toEqual({
            ok: false,
            message: 'Cadastro não encontrado.',
        });
    });
    it('recusa dados inválidos sem chamar a API', async () => {
        const result = await savePartyConsentAction('x', { email: true, whatsapp: true });
        expect(result.ok).toBe(false);
        expect(apiFetch).not.toHaveBeenCalled();
    });
});

describe('requestWhatsAppConsentAction', () => {
    it('pede o consentimento pelo WhatsApp', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        expect(await requestWhatsAppConsentAction(id)).toEqual({ ok: true });
        expect(apiFetch).toHaveBeenCalledWith(
            `/parties/${id}/consent/whatsapp/request`,
            expect.anything(),
            { method: 'POST' },
        );
    });
    it('mostra o limite de pedidos', async () => {
        vi.mocked(apiFetch).mockRejectedValue(
            new ApiError(
                409,
                'CONFLICT',
                'Limite de pedidos atingido. Tente novamente amanhã.',
                {},
            ),
        );
        expect(await requestWhatsAppConsentAction(id)).toMatchObject({ ok: false });
    });
});
