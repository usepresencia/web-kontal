// @vitest-environment jsdom
import {
    loadPartyConsentAction,
    requestWhatsAppConsentAction,
    savePartyConsentAction,
} from '@/actions/party-consent';
import type { PartyConsent } from '@/lib/api/schemas/party-consent';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PartyNotificationsSection } from './party-notifications-section';

vi.mock('@/actions/party-consent', () => ({
    loadPartyConsentAction: vi.fn(),
    savePartyConsentAction: vi.fn(),
    requestWhatsAppConsentAction: vi.fn(),
}));
vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));

const ID = '11111111-1111-4111-8111-111111111111';
const AT = '2026-11-12T15:00:00.000Z';
const consent = (partial: Partial<PartyConsent> = {}): PartyConsent => ({
    email: { status: 'ACCEPTED', source: 'SYSTEM', changedAt: null },
    whatsapp: { status: 'UNKNOWN', source: 'SYSTEM', changedAt: null },
    ...partial,
});

beforeEach(() => {
    vi.mocked(loadPartyConsentAction).mockResolvedValue(consent());
    vi.mocked(savePartyConsentAction).mockResolvedValue({ ok: true });
    vi.mocked(requestWhatsAppConsentAction).mockResolvedValue({ ok: true });
});
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

const email = () => screen.findByRole('checkbox', { name: 'E-mail' });
const whatsapp = () => screen.findByRole('checkbox', { name: 'WhatsApp' });

it('mostra e-mail ativo por padrão e WhatsApp sem consentimento', async () => {
    render(<PartyNotificationsSection partyId={ID} />);
    expect((await email()).getAttribute('aria-checked')).toBe('true');
    expect((await whatsapp()).getAttribute('aria-checked')).toBe('false');
    expect(screen.getByText('Ativo')).toBeDefined();
    expect(screen.getByText('Sem consentimento')).toBeDefined();
});

it.each([
    [
        'e-mail descadastrado pelo cliente',
        { email: { status: 'OPTED_OUT', source: 'LINK', changedAt: AT } },
        'Descadastrado pelo cliente em 12/11',
    ],
    [
        'WhatsApp aguardando resposta',
        { whatsapp: { status: 'PENDING', source: 'SYSTEM', changedAt: AT } },
        'Aguardando resposta',
    ],
    [
        'WhatsApp aceito pelo cliente',
        { whatsapp: { status: 'ACCEPTED', source: 'BUTTON', changedAt: AT } },
        'Aceito pelo cliente em 12/11',
    ],
    [
        'WhatsApp ativado pelo dono',
        { whatsapp: { status: 'ACCEPTED', source: 'OWNER', changedAt: AT } },
        'Ativado pelo dono em 12/11',
    ],
    [
        'WhatsApp recusado pelo cliente',
        { whatsapp: { status: 'REFUSED', source: 'BUTTON', changedAt: AT } },
        'Recusou em 12/11',
    ],
] as const)('rotula: %s', async (_name, partial, label) => {
    vi.mocked(loadPartyConsentAction).mockResolvedValue(consent(partial as never));
    render(<PartyNotificationsSection partyId={ID} />);
    expect(await screen.findByText(label)).toBeDefined();
});

it('marcar o WhatsApp grava os dois canais e recarrega', async () => {
    render(<PartyNotificationsSection partyId={ID} />);
    fireEvent.click(await whatsapp());
    await waitFor(() =>
        expect(savePartyConsentAction).toHaveBeenCalledWith(ID, { email: true, whatsapp: true }),
    );
    await waitFor(() => expect(loadPartyConsentAction).toHaveBeenCalledTimes(2));
});

it('desmarcar o e-mail grava o e-mail desligado', async () => {
    render(<PartyNotificationsSection partyId={ID} />);
    fireEvent.click(await email());
    await waitFor(() =>
        expect(savePartyConsentAction).toHaveBeenCalledWith(ID, { email: false, whatsapp: false }),
    );
});

it('pede confirmação ao reativar quem optou por sair e só então confirma', async () => {
    vi.mocked(loadPartyConsentAction).mockResolvedValue(
        consent({ whatsapp: { status: 'REFUSED', source: 'BUTTON', changedAt: AT } }),
    );
    vi.mocked(savePartyConsentAction).mockResolvedValueOnce({
        ok: false,
        needsConfirmation: true,
        message: 'Este cliente optou por não receber. Reativar mesmo assim?',
    });
    render(<PartyNotificationsSection partyId={ID} />);
    fireEvent.click(await whatsapp());
    expect(
        await screen.findByText('Este cliente optou por não receber. Reativar mesmo assim?'),
    ).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Reativar' }));
    await waitFor(() =>
        expect(savePartyConsentAction).toHaveBeenLastCalledWith(ID, {
            email: true,
            whatsapp: true,
            confirmOverride: true,
        }),
    );
});

it('cancelar a confirmação não grava nada além da primeira tentativa', async () => {
    vi.mocked(savePartyConsentAction).mockResolvedValueOnce({
        ok: false,
        needsConfirmation: true,
        message: 'Reativar mesmo assim?',
    });
    render(<PartyNotificationsSection partyId={ID} />);
    fireEvent.click(await whatsapp());
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByText('Reativar mesmo assim?')).toBeNull();
    expect(savePartyConsentAction).toHaveBeenCalledTimes(1);
});

it('oferece reenviar o pedido enquanto não houve aceite e esconde depois', async () => {
    vi.mocked(loadPartyConsentAction).mockResolvedValue(
        consent({ whatsapp: { status: 'PENDING', source: 'SYSTEM', changedAt: AT } }),
    );
    const view = render(<PartyNotificationsSection partyId={ID} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reenviar pedido' }));
    await waitFor(() => expect(requestWhatsAppConsentAction).toHaveBeenCalledWith(ID));
    view.unmount();
    vi.mocked(loadPartyConsentAction).mockResolvedValue(
        consent({ whatsapp: { status: 'ACCEPTED', source: 'BUTTON', changedAt: AT } }),
    );
    render(<PartyNotificationsSection partyId={ID} />);
    await whatsapp();
    expect(screen.queryByRole('button', { name: 'Reenviar pedido' })).toBeNull();
});

it('usa o checkbox desenhado do projeto, e não o campo nativo', async () => {
    const { container } = render(<PartyNotificationsSection partyId={ID} />);
    await email();
    expect(container.querySelector('input[type="checkbox"]')).toBeNull();
    expect(container.querySelectorAll('[role="checkbox"]')).toHaveLength(2);
});

it('o toque no texto da linha alterna o canal', async () => {
    render(<PartyNotificationsSection partyId={ID} />);
    fireEvent.click(await screen.findByText('Sem consentimento'));
    await waitFor(() =>
        expect(savePartyConsentAction).toHaveBeenCalledWith(ID, { email: true, whatsapp: true }),
    );
});
