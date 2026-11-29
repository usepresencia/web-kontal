// @vitest-environment jsdom
import { confirmUnsubscribeAction } from '@/actions/unsubscribe';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { UnsubscribeConfirm } from './unsubscribe-confirm';

vi.mock('@/actions/unsubscribe', () => ({ confirmUnsubscribeAction: vi.fn() }));
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

it('pergunta antes de descadastrar e usa o nome da contraparte', () => {
    render(<UnsubscribeConfirm token="a.b" partyName="Acme Comércio" />);
    expect(screen.getByText(/Acme Comércio/)).toBeDefined();
    expect(confirmUnsubscribeAction).not.toHaveBeenCalled();
});

it('confirma e mostra que o e-mail foi descadastrado', async () => {
    vi.mocked(confirmUnsubscribeAction).mockResolvedValue({ ok: true });
    render(<UnsubscribeConfirm token="a.b" partyName="Acme Comércio" />);
    fireEvent.click(screen.getByRole('button', { name: 'Deixar de receber' }));
    await waitFor(() => expect(confirmUnsubscribeAction).toHaveBeenCalledWith('a.b'));
    expect(
        await screen.findByText('Pronto. Você não receberá mais estes avisos por e-mail.'),
    ).toBeDefined();
});

it('mostra o erro quando não consegue descadastrar', async () => {
    vi.mocked(confirmUnsubscribeAction).mockResolvedValue({ ok: false });
    render(<UnsubscribeConfirm token="a.b" partyName="Acme Comércio" />);
    fireEvent.click(screen.getByRole('button', { name: 'Deixar de receber' }));
    expect(await screen.findByRole('alert')).toBeDefined();
});
