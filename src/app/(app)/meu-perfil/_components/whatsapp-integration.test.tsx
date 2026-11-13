// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WhatsAppIntegration } from './whatsapp-integration';
const { start, refresh, regenerate, notify, list, disconnect } = vi.hoisted(() => ({
    start: vi.fn(),
    list: vi.fn(),
    disconnect: vi.fn(),
    refresh: vi.fn(),
    regenerate: vi.fn(),
    notify: vi.fn(),
}));
vi.mock('@/actions/whatsapp', () => ({
    startEvolutionAction: start,
    refreshWhatsAppAction: refresh,
    regenerateWhatsAppQrAction: regenerate,
    disconnectWhatsAppAction: disconnect,
    loadWhatsAppConnectionsAction: list,
    connectMetaAction: vi.fn(),
}));
vi.mock('@/actions/whatsapp-conversation', () => ({
    loadWhatsAppConversationAction: vi.fn(),
    sendWhatsAppTextAction: vi.fn(),
    sendWhatsAppTemplateAction: vi.fn(),
}));
vi.mock('@/actions/whatsapp-templates', () => ({ loadWhatsAppTemplatesAction: vi.fn() }));
vi.mock('@/actions/whatsapp-auto-replies', () => ({
    loadAutoRepliesAction: vi.fn().mockResolvedValue([]),
    saveAutoReplyAction: vi.fn(),
}));
vi.mock('./whatsapp-templates-panel', () => ({
    WhatsAppTemplatesPanel: () => <div>Gerenciador de templates</div>,
}));
vi.mock('../_hooks/use-meta-signup', () => ({
    useMetaSignup: () => ({ ready: false, loading: false, connect: vi.fn() }),
}));
vi.mock('@/lib/_utils/notify', () => ({ notify }));
const connection = {
    id: '11111111-1111-4111-8111-111111111111',
    provider: 'EVOLUTION' as const,
    status: 'CONNECTED' as const,
    phoneNumber: '(11) 90000-0000',
    displayName: 'Kontal',
    canSend: true,
    blockers: [],
    qualityRating: null,
    checkedAt: null,
    connectedAt: '2026-11-07T00:00:00.000Z',
};
const qrImage = 'data:image/png;base64,iVBORw0KGgo=';
const evolutionOptions = { evolutionAvailable: true, meta: null };

beforeEach(() => {
    vi.clearAllMocks();
    list.mockResolvedValue({ ok: true, data: [] });
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllEnvs();
});

const chooseEvolution = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Conectar WhatsApp' }));
    fireEvent.click(screen.getByRole('button', { name: /API WhatsApp Presencia/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Conectar' }));
};

it('convida a conectar e esconde a ação de quem não é o proprietário', () => {
    render(<WhatsAppIntegration options={evolutionOptions} />);
    expect(screen.getByText('Conecte o WhatsApp da empresa')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Conectar WhatsApp' })).toBeNull();
    expect(screen.getByText(/Somente o proprietário/)).toBeDefined();
});

it('gera o QR Code e conclui quando a consulta confirma o pareamento', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    start.mockResolvedValue({
        ok: true,
        data: { connectionId: connection.id, qrCodeBase64: qrImage },
    });
    refresh.mockResolvedValue({ ok: true, data: connection });
    render(<WhatsAppIntegration canManage options={evolutionOptions} />);
    chooseEvolution();
    expect(await screen.findByAltText('QR Code para conectar o WhatsApp da empresa')).toBeDefined();
    await act(async () => {
        await vi.advanceTimersByTimeAsync(3100);
    });
    await waitFor(() => expect(notify).toHaveBeenCalledWith('success', 'WhatsApp conectado.'));
    expect(await screen.findByText('Kontal')).toBeDefined();
});

it('falha na identificação encerra loading e mostra toast', async () => {
    start.mockResolvedValue({ ok: false, message: 'Evolution indisponível' });
    render(<WhatsAppIntegration canManage options={evolutionOptions} />);
    chooseEvolution();
    await waitFor(() => expect(notify).toHaveBeenCalledWith('error', 'Evolution indisponível'));
    await waitFor(() => expect(screen.queryByText('Identificando conexão…')).toBeNull());
});

it('para a consulta e avisa quando ela falha durante o pareamento', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    start.mockResolvedValue({
        ok: true,
        data: { connectionId: connection.id, qrCodeBase64: qrImage },
    });
    refresh.mockResolvedValue({ ok: false, message: 'Consulta recusada' });
    render(<WhatsAppIntegration canManage options={evolutionOptions} />);
    chooseEvolution();
    await screen.findByAltText('QR Code para conectar o WhatsApp da empresa');
    await act(async () => {
        await vi.advanceTimersByTimeAsync(3100);
    });
    await waitFor(() => expect(notify).toHaveBeenCalledWith('error', 'Consulta recusada'));
    expect(screen.getByText(/A consulta foi interrompida/)).toBeDefined();
});

it('desconecta pela confirmação e volta ao convite', async () => {
    disconnect.mockResolvedValue({ ok: true });
    render(<WhatsAppIntegration canManage connections={[connection]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Desconectar' }));
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(dialog.querySelector('button:last-child')!);
    await waitFor(() => expect(disconnect).toHaveBeenCalledWith(connection.id));
    expect(await screen.findByText('Conecte o WhatsApp da empresa')).toBeDefined();
    expect(notify).toHaveBeenCalledWith('success', 'WhatsApp desconectado.');
});

it('avisa quando a atualização não confirma a conexão', async () => {
    refresh.mockResolvedValue({ ok: true, data: { ...connection, status: 'ERROR' } });
    render(<WhatsAppIntegration canManage connections={[connection]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar conexão' }));
    await waitFor(() =>
        expect(notify).toHaveBeenCalledWith(
            'error',
            'A conexão não foi confirmada. Tente reconectar.',
        ),
    );
});

it('bypass é ignorado em produção', () => {
    vi.stubEnv('NODE_ENV', 'production');
    render(<WhatsAppIntegration canManage />);
    expect(screen.getByText('Conecte o WhatsApp da empresa')).toBeDefined();
    expect(screen.queryByText('Kontal · Demonstração')).toBeNull();
});

it.each(['official', 'qr'] as const)(
    'bypass dev %s permite desconectar, reconectar e atualizar sem chamadas reais',
    async mode => {
        vi.stubEnv('NODE_ENV', 'development');
        render(<WhatsAppIntegration canManage previewMode={mode} previewConnected />);
        expect(
            await screen.findByText('Kontal · Demonstração', {}, { timeout: 12_000 }),
        ).toBeDefined();
        const disconnectPreview = async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Desconectar' }));
            const dialog = screen.getByRole('alertdialog');
            fireEvent.click(dialog.querySelector('button:last-child')!);
            await waitFor(
                () =>
                    expect(screen.getByRole('button', { name: 'Conectar WhatsApp' })).toBeDefined(),
                { timeout: 12_000 },
            );
        };
        await disconnectPreview();
        fireEvent.click(screen.getByRole('button', { name: 'Conectar WhatsApp' }));
        fireEvent.click(
            screen.getByRole('button', {
                name: mode === 'qr' ? /API WhatsApp Presencia/ : /API WhatsApp Business/,
            }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Conectar' }));
        if (mode === 'qr') {
            await waitFor(
                () =>
                    expect(
                        screen.getByLabelText('QR Code ilustrativo de desenvolvimento'),
                    ).toBeDefined(),
                { timeout: 12_000 },
            );
            await waitFor(() =>
                expect(
                    (
                        screen.getByRole('button', {
                            name: 'Confirmar pareamento (dev)',
                        }) as HTMLButtonElement
                    ).disabled,
                ).toBe(false),
            );
            fireEvent.click(screen.getByRole('button', { name: 'Confirmar pareamento (dev)' }));
        }
        await waitFor(() => expect(screen.getByText('Kontal · Demonstração')).toBeDefined(), {
            timeout: 12_000,
        });
        fireEvent.click(screen.getByRole('button', { name: 'Atualizar conexão' }));
        await waitFor(() => expect(screen.queryByText('Identificando conexão…')).toBeNull(), {
            timeout: 12_000,
        });
        await disconnectPreview();
        for (const action of [start, refresh, regenerate, list, disconnect])
            expect(action).not.toHaveBeenCalled();
    },
    40_000,
);

it('bypass dev começa sem conexão, como o fluxo real', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(<WhatsAppIntegration canManage />);
    expect(
        await screen.findByText('Conecte o WhatsApp da empresa', {}, { timeout: 5000 }),
    ).toBeDefined();
    expect(screen.queryByText('Kontal · Demonstração')).toBeNull();
});

it('separa status e templates da Meta em abas acessíveis e mantém status como padrão', async () => {
    render(<WhatsAppIntegration canManage connections={[{ ...connection, provider: 'META' }]} />);
    const status = screen.getByRole('tab', { name: 'Status Conexão' });
    const templates = screen.getByRole('tab', { name: 'Templates' });
    expect(status.getAttribute('aria-selected')).toBe('true');
    expect(screen.queryByText('Gerenciador de templates')).toBeNull();
    fireEvent.mouseDown(templates, { button: 0, ctrlKey: false });
    expect(templates.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Gerenciador de templates')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Desconectar' })).toBeNull();
    fireEvent.mouseDown(status, { button: 0, ctrlKey: false });
    expect(screen.getByRole('button', { name: 'Desconectar' })).toBeDefined();
});

it('oferece templates para Evolution e mantém o gerenciamento restrito ao proprietário', () => {
    const { unmount } = render(<WhatsAppIntegration canManage connections={[connection]} />);
    expect(screen.getByRole('tab', { name: 'Templates' })).toBeDefined();
    unmount();
    render(<WhatsAppIntegration connections={[{ ...connection, provider: 'META' }]} />);
    expect(screen.queryByRole('tab', { name: 'Templates' })).toBeNull();
});
