import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const createSessionAction = vi.fn();
vi.mock('@/actions/session', () => ({ createSessionAction }));
const apiFetch = vi.fn();
vi.mock('@/lib/api/client', () => ({ apiFetch }));
const writeReturnPath = vi.fn();
const writeTenantId = vi.fn();
const clearSession = vi.fn();
vi.mock('@/lib/auth/session-cookies', () => ({ writeReturnPath, writeTenantId, clearSession }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
const { ApiError } = await import('@/lib/api/errors');
vi.mock('@/lib/config/env', () => ({
    kontalApiUrl: () => 'http://api.test',
    presenciaUrl: () => 'http://presencia.test',
}));
vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`REDIRECT:${url}`);
    },
}));
const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

const {
    previewInvitationAction,
    startInvitationSessionAction,
    setPasswordAction,
    loginToAcceptAction,
    acceptFromLinkAction,
    switchAccountAction,
} = await import('./invitation-claim');

const TOKEN = 'a'.repeat(43);
const preview = {
    id: '11111111-1111-4111-8111-111111111111',
    companyName: 'Presencia Ltda',
    invitedEmail: 'na***@gmail.com',
    role: 'OPERATIONAL',
    account: 'NEW',
};
const reply = (status: number, body: unknown) => ({
    ok: status < 400,
    status,
    json: async () => body,
});

beforeEach(() => vi.clearAllMocks());

describe('previewInvitationAction', () => {
    it('busca o convite pelo token, sem login', async () => {
        fetchMock.mockResolvedValue(reply(200, preview));
        expect(await previewInvitationAction(TOKEN)).toEqual({ ok: true, data: preview });
        expect(fetchMock).toHaveBeenCalledWith(`http://api.test/public/invitations/${TOKEN}`, {
            cache: 'no-store',
        });
    });
    it('token malformado ou convite que não vale mais vira indisponível', async () => {
        expect(await previewInvitationAction('<x>')).toEqual({ ok: false });
        fetchMock.mockResolvedValue(reply(410, { message: 'não vale' }));
        expect(await previewInvitationAction(TOKEN)).toEqual({ ok: false });
    });
});

describe('startInvitationSessionAction', () => {
    it('troca o link por uma sessão e grava o cookie como o SSO', async () => {
        fetchMock.mockResolvedValue(reply(200, { idToken: 'x.y.z' }));
        createSessionAction.mockResolvedValue({ ok: true });
        expect(await startInvitationSessionAction(TOKEN)).toEqual({ ok: true });
        expect(createSessionAction).toHaveBeenCalledWith('x.y.z');
    });
    it('mostra a mensagem da API quando o link não abre a sessão', async () => {
        fetchMock.mockResolvedValue(reply(409, { message: 'Este e-mail já tem senha.' }));
        expect(await startInvitationSessionAction(TOKEN)).toEqual({
            ok: false,
            message: 'Este e-mail já tem senha.',
        });
        expect(createSessionAction).not.toHaveBeenCalled();
    });
});

describe('setPasswordAction', () => {
    it('recusa senha curta sem chamar a API', async () => {
        expect(await setPasswordAction('curta')).toEqual({
            ok: false,
            message: 'Use de 8 a 256 caracteres.',
        });
        expect(apiFetch).not.toHaveBeenCalled();
    });
    it('recusa senha acima de 256 caracteres sem chamar a API', async () => {
        expect((await setPasswordAction('a'.repeat(257))).ok).toBe(false);
        expect(apiFetch).not.toHaveBeenCalled();
    });
    it('define a senha pela API e grava a sessão nova, porque a senha revoga a do link', async () => {
        apiFetch.mockResolvedValue({ idToken: 'novo.id.token' });
        createSessionAction.mockResolvedValue({ ok: true });
        expect(await setPasswordAction('senha-segura')).toEqual({ ok: true });
        expect(apiFetch).toHaveBeenCalledWith('/auth/password', expect.anything(), {
            method: 'POST',
            body: { password: 'senha-segura' },
            tenant: false,
        });
        expect(createSessionAction).toHaveBeenCalledWith('novo.id.token');
    });
    it('sessão nova recusada vira erro, sem seguir para o aceite', async () => {
        apiFetch.mockResolvedValue({ idToken: 'novo.id.token' });
        createSessionAction.mockResolvedValue({ ok: false });
        expect(await setPasswordAction('senha-segura')).toEqual({
            ok: false,
            message: 'Senha salva. Entre de novo pelo link do convite.',
        });
    });
});

describe('loginToAcceptAction', () => {
    it('guarda a volta ao convite e leva ao login do Presencia', async () => {
        await expect(loginToAcceptAction(TOKEN)).rejects.toThrow(
            'REDIRECT:http://presencia.test/login?next=kontal',
        );
        expect(writeReturnPath).toHaveBeenCalledWith(`/convites/${TOKEN}`);
    });
});

describe('acceptFromLinkAction', () => {
    const ID = '11111111-1111-4111-8111-111111111111';
    it('aceita, grava a empresa e vai para a home', async () => {
        apiFetch.mockResolvedValue({ companyId: '22222222-2222-4222-8222-222222222222' });
        await expect(acceptFromLinkAction(ID)).rejects.toThrow('REDIRECT:/home');
        expect(writeTenantId).toHaveBeenCalledWith('22222222-2222-4222-8222-222222222222');
    });
    it('e-mail de outra conta é diferente dos demais erros', async () => {
        apiFetch.mockRejectedValue(new ApiError(403, 'FORBIDDEN', 'Entre com o e-mail convidado.'));
        expect(await acceptFromLinkAction(ID)).toEqual({ ok: false, otherAccount: true });
        apiFetch.mockRejectedValue(
            new ApiError(410, 'INVITATION_UNAVAILABLE', 'Este convite não vale mais.'),
        );
        expect(await acceptFromLinkAction(ID)).toEqual({
            ok: false,
            otherAccount: false,
            message: 'Este convite não vale mais.',
        });
    });
});

describe('switchAccountAction', () => {
    it('sai da sessão, guarda a volta ao convite e passa pela saída do Presencia', async () => {
        await expect(switchAccountAction(TOKEN)).rejects.toThrow(
            'REDIRECT:http://presencia.test/api/logout',
        );
        expect(clearSession).toHaveBeenCalled();
        expect(writeReturnPath).toHaveBeenCalledWith(`/convites/${TOKEN}`);
    });
});
