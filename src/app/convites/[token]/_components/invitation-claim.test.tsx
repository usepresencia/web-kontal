// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const actions = vi.hoisted(() => ({
    createPasswordUrlAction: vi.fn(),
    loginToAcceptAction: vi.fn(),
    acceptFromLinkAction: vi.fn(),
    switchAccountAction: vi.fn(),
}));
vi.mock('@/actions/invitation-claim', () => actions);

const { InvitationClaim } = await import('./invitation-claim');

const TOKEN = 'a'.repeat(43);
const preview = {
    id: '11111111-1111-4111-8111-111111111111',
    companyName: 'Presencia Ltda',
    invitedEmail: 'na***@gmail.com',
    role: 'OPERATIONAL' as const,
    account: 'NEW' as const,
};
const assign = vi.fn();
const accept = () => fireEvent.click(screen.getByRole('button', { name: 'Aceitar convite' }));

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('location', { ...window.location, assign });
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

it('primeiro acesso: vai criar a senha no auth', async () => {
    const url = 'https://auth.test/password/create#code=c';
    actions.createPasswordUrlAction.mockResolvedValue({ ok: true, url });
    render(<InvitationClaim token={TOKEN} preview={preview} signedIn={false} />);
    accept();
    await waitFor(() => expect(assign).toHaveBeenCalledWith(url));
    expect(actions.createPasswordUrlAction).toHaveBeenCalledWith(TOKEN);
    expect(actions.acceptFromLinkAction).not.toHaveBeenCalled();
    expect(screen.getByText('Abrindo o login…')).toBeDefined();
});

it('libera a tela restaurada do histórico', async () => {
    actions.createPasswordUrlAction.mockResolvedValue({ ok: true, url: 'https://auth.test/x' });
    render(<InvitationClaim token={TOKEN} preview={preview} signedIn={false} />);
    accept();
    await screen.findByText('Abrindo o login…');
    await act(async () => {
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    expect(screen.queryByText('Abrindo o login…')).toBeNull();
});

it('mostra a recusa da API sem sair da tela', async () => {
    actions.createPasswordUrlAction.mockResolvedValue({ ok: false, message: 'Muitas tentativas.' });
    render(<InvitationClaim token={TOKEN} preview={preview} signedIn={false} />);
    accept();
    expect(await screen.findByText('Muitas tentativas.')).toBeDefined();
    expect(assign).not.toHaveBeenCalled();
});

it('quem já tem senha vai ao login e volta para o convite', async () => {
    actions.loginToAcceptAction.mockResolvedValue({ url: '/api/auth/login?returnTo=x' });
    render(
        <InvitationClaim
            token={TOKEN}
            preview={{ ...preview, account: 'PASSWORD' }}
            signedIn={false}
        />,
    );
    accept();
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/api/auth/login?returnTo=x'));
    expect(actions.createPasswordUrlAction).not.toHaveBeenCalled();
});

it('logado com outro e-mail: avisa para quem é o convite e oferece trocar de conta', async () => {
    actions.acceptFromLinkAction.mockResolvedValue({ ok: false, otherAccount: true });
    render(<InvitationClaim token={TOKEN} preview={preview} signedIn />);
    accept();
    expect(await screen.findByText('Este convite é para na***@gmail.com.')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Sair e entrar com outra conta' }));
    await waitFor(() => expect(actions.switchAccountAction).toHaveBeenCalledWith(TOKEN));
});

it('logado com o e-mail certo, outra falha mostra a mensagem e não oferece trocar de conta', async () => {
    actions.acceptFromLinkAction.mockResolvedValue({
        ok: false,
        otherAccount: false,
        message: 'Este convite não vale mais.',
    });
    render(<InvitationClaim token={TOKEN} preview={preview} signedIn />);
    accept();
    expect(await screen.findByText('Este convite não vale mais.')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Sair e entrar com outra conta' })).toBeNull();
});
