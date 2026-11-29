import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { writeTenantId } from '@/lib/auth/session-cookies';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { acceptInvitationAction, inviteUserAction, resendInvitationAction } from './invitations';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/lib/auth/session-cookies', () => ({ writeTenantId: vi.fn() }));
vi.mock('next/navigation', () => ({
    redirect: vi.fn(() => {
        throw new Error('NEXT_REDIRECT');
    }),
}));
const id = '11111111-1111-4111-8111-111111111111';
const form = () => {
    const data = new FormData();
    data.set('email', 'ana@example.com');
    data.set('name', 'Ana');
    data.set('role', 'ACCOUNTANT');
    data.append('deliveryChannels', 'EMAIL');
    data.set('phone', '(11) 98765-4321');
    return data;
};
beforeEach(() => vi.clearAllMocks());
describe('ações de convite', () => {
    it('rejeita papel inválido sem chamar API', async () => {
        const data = form();
        data.set('role', 'INTERNAL_ADMIN');
        expect((await inviteUserAction({ ok: false }, data)).ok).toBe(false);
        expect(apiFetch).not.toHaveBeenCalled();
    });
    it('não anuncia e-mail enviado quando apenas o convite foi salvo', async () => {
        vi.mocked(apiFetch).mockResolvedValueOnce({ id, deliveryStatus: 'FAILED' });
        const result = await inviteUserAction({ ok: false }, form());
        expect(result.ok).toBe(false);
        expect(result.title).toBe('Convite criado, envio não concluído');
    });
    it('mostra erro de configuração Mailtrap como mensagem de formulário', async () => {
        vi.mocked(apiFetch).mockRejectedValueOnce(
            new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Envio não configurado', {}),
        );
        expect(await inviteUserAction({ ok: false }, form())).toMatchObject({
            ok: false,
            message: 'Envio não configurado',
        });
    });
    it('não ativa empresa quando o aceite foi recusado', async () => {
        vi.mocked(apiFetch).mockRejectedValueOnce(
            new ApiError(403, 'FORBIDDEN', 'E-mail incorreto', {}),
        );
        expect((await acceptInvitationAction(id)).ok).toBe(false);
        expect(writeTenantId).not.toHaveBeenCalled();
    });
    it('ativa somente a empresa devolvida pela API após aceite', async () => {
        vi.mocked(apiFetch).mockResolvedValueOnce({ companyId: id });
        await expect(acceptInvitationAction(id)).rejects.toThrow('NEXT_REDIRECT');
        expect(writeTenantId).toHaveBeenCalledWith(id);
    });
    it('não envia IDs malformados para o endpoint de reenvio', async () => {
        expect((await resendInvitationAction('../outro')).ok).toBe(false);
        expect(apiFetch).not.toHaveBeenCalled();
    });
});

it('exige ao menos um método de envio', async () => {
    const data = form();
    data.delete('deliveryChannels');
    const result = await inviteUserAction({ ok: false }, data);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).toContain('Escolha ao menos um método de envio.');
    expect(apiFetch).not.toHaveBeenCalled();
});

it('informa envio pendente e encaminha os canais escolhidos', async () => {
    const data = form();
    data.delete('deliveryChannels');
    data.append('deliveryChannels', 'WHATSAPP');
    data.append('deliveryChannels', 'EMAIL');
    data.set('phone', '(11) 98765-4321');
    vi.mocked(apiFetch).mockResolvedValueOnce({ id, deliveryStatus: 'PENDING' });
    const result = await inviteUserAction({ ok: false }, data);
    expect(result).toMatchObject({ ok: true });
    expect(result.message).toContain('aguarda');
    expect(apiFetch).toHaveBeenCalledWith('/company/invitations', expect.anything(), {
        method: 'POST',
        body: {
            email: 'ana@example.com',
            name: 'Ana',
            role: 'ACCOUNTANT',
            deliveryChannels: ['WHATSAPP', 'EMAIL'],
            phone: '(11) 98765-4321',
        },
    });
});

it('exige um WhatsApp válido do convidado quando o WhatsApp é escolhido', async () => {
    const data = form();
    data.append('deliveryChannels', 'WHATSAPP');
    data.set('phone', '(11) 9');
    const result = await inviteUserAction({ ok: false }, data);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).toContain('Informe o WhatsApp do convidado.');
    expect(apiFetch).not.toHaveBeenCalled();
});

it('mantém o telefone quando o convite sai somente por e-mail', async () => {
    const data = form();
    data.set('phone', '(11) 98765-4321');
    vi.mocked(apiFetch).mockResolvedValueOnce({ id, deliveryStatus: 'PENDING' });
    await inviteUserAction({ ok: false }, data);
    const body = vi.mocked(apiFetch).mock.calls[0][2]?.body as Record<string, unknown>;
    expect(body.deliveryChannels).toEqual(['EMAIL']);
    expect(body.phone).toBe('(11) 98765-4321');
});

it('convite só por e-mail também exige o WhatsApp do convidado', async () => {
    const data = form();
    data.delete('phone');
    const result = await inviteUserAction({ ok: false }, data);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).toContain('Informe o WhatsApp do convidado.');
    expect(apiFetch).not.toHaveBeenCalled();
});
