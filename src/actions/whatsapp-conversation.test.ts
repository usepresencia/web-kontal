import { apiFetch } from '@/lib/api/client';
import { beforeEach, expect, it, vi } from 'vitest';
import {
    loadWhatsAppConversationAction,
    sendWhatsAppTemplateAction,
    sendWhatsAppTextAction,
} from './whatsapp-conversation';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('next/navigation', () => ({ unstable_rethrow: vi.fn() }));

const id = '11111111-1111-4111-8111-111111111111';
beforeEach(() => vi.clearAllMocks());

it('consulta a conversa com o telefone codificado na query', async () => {
    vi.mocked(apiFetch).mockResolvedValue({});
    await loadWhatsAppConversationAction(id, '(11) 90000-0000');
    expect(vi.mocked(apiFetch).mock.calls[0][0]).toBe(
        `/company/whatsapp/${id}/conversation?phone=%2811%29+90000-0000`,
    );
});

it('recusa conexão e telefone inválidos sem chamar a api', async () => {
    expect(await loadWhatsAppConversationAction('x', '11900000000')).toMatchObject({ ok: false });
    expect(await loadWhatsAppConversationAction(id, '12')).toMatchObject({ ok: false });
    expect(apiFetch).not.toHaveBeenCalled();
});

it('envia texto livre sem repetir a conexão no corpo', async () => {
    vi.mocked(apiFetch).mockResolvedValue({});
    await sendWhatsAppTextAction({ connectionId: id, phone: '11900000000', text: ' Olá ' });
    expect(apiFetch).toHaveBeenCalledWith(`/company/whatsapp/${id}/messages`, expect.anything(), {
        method: 'POST',
        body: { phone: '11900000000', text: 'Olá' },
    });
});

it('recusa texto vazio e campos desconhecidos', async () => {
    expect(
        await sendWhatsAppTextAction({ connectionId: id, phone: '11900000000', text: '  ' }),
    ).toMatchObject({ ok: false });
    expect(
        await sendWhatsAppTextAction({
            connectionId: id,
            phone: '11900000000',
            text: 'a',
            extra: 1,
        }),
    ).toMatchObject({ ok: false });
    expect(apiFetch).not.toHaveBeenCalled();
});

it('envia template com os parâmetros informados', async () => {
    vi.mocked(apiFetch).mockResolvedValue({});
    await sendWhatsAppTemplateAction({
        connectionId: id,
        phone: '11900000000',
        templateId: '123456',
        parameters: ['Ana'],
    });
    expect(apiFetch).toHaveBeenCalledWith(
        `/company/whatsapp/${id}/messages/template`,
        expect.anything(),
        {
            method: 'POST',
            body: { phone: '11900000000', templateId: '123456', parameters: ['Ana'] },
        },
    );
});
