// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createWhatsAppDevTransport } from '../_utils/whatsapp-dev-transport';
import { RequestInformationButton } from './request-information-dialog';

vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));

const request = {
    recipient: { name: 'Ana', phone: '(11) 90000-0001' },
    title: 'Identificar um pagamento',
    detail: 'Pix de R$ 350,00',
};

const open = (mode: 'official' | 'qr') => {
    vi.stubEnv('NODE_ENV', 'development');
    const { transport } = createWhatsAppDevTransport(mode, true);
    render(
        <RequestInformationButton
            request={request}
            transport={transport.conversation!}
            connections={async () => {
                const response = await transport.list();
                return response.ok ? response.data : [];
            }}
        />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Solicitar informação' }));
};
const chooseConnection = async () => {
    fireEvent.click(await screen.findByRole('button', { name: /Kontal · Demonstração/ }));
};

beforeEach(() => {
    vi.useRealTimers();
    HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
});

it('volta às conexões pelo chevron ao lado do título', async () => {
    open('official');
    await chooseConnection();
    fireEvent.click(await screen.findByRole('button', { name: 'Voltar para as conexões' }));
    expect(await screen.findByRole('list', { name: 'Conexões disponíveis' })).toBeDefined();
});

it('lista as conexões disponíveis com o destinatário e o contexto', async () => {
    open('official');
    expect(await screen.findByRole('list', { name: 'Conexões disponíveis' })).toBeDefined();
    expect(screen.getByText('Ana · (11) 90000-0001')).toBeDefined();
    expect(screen.getByText('Identificar um pagamento')).toBeDefined();
    expect(screen.getByText('API WhatsApp Business')).toBeDefined();
});

it('na API oficial com a janela fechada oferece só o envio de template', async () => {
    open('official');
    await chooseConnection();
    expect(await screen.findByText('Aguardando abrir janela')).toBeDefined();
    expect(screen.getByText(/Aguarde a resposta do contato/)).toBeDefined();
    expect(screen.queryByRole('textbox', { name: 'Mensagem' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Enviar template' })).toBeDefined();
});

it('envia o template com as variáveis preenchidas pelo mapeamento, sem campos para digitar', async () => {
    open('official');
    await chooseConnection();
    fireEvent.click(await screen.findByRole('button', { name: 'Enviar template' }));
    fireEvent.click(await screen.findByRole('combobox'));
    expect(screen.queryByRole('option', { name: 'convite_usuario' })).toBeNull();
    expect(screen.getByRole('option', { name: 'notificacao_contabil' })).toBeDefined();
    fireEvent.click(await screen.findByRole('option', { name: 'solicitar_informacao' }));
    expect(screen.queryByLabelText(/Variável/)).toBeNull();
    expect(
        screen.getByText(
            'Olá, Ana! Precisamos de uma informação: Identificar um pagamento. Detalhes: Pix de R$ 350,00. Pode nos ajudar?',
        ),
    ).toBeDefined();
    fireEvent.click(screen.getAllByRole('button', { name: 'Enviar template' }).at(-1)!);
    await waitFor(() =>
        expect(screen.getByRole('log').textContent).toContain('Precisamos de uma informação'),
    );
});

it('na Evolution permite mensagem livre e lista só os templates prontos', async () => {
    open('qr');
    await chooseConnection();
    const field = await screen.findByRole('textbox', { name: 'Mensagem' });
    expect(screen.queryByText('Aguardando abrir janela')).toBeNull();
    fireEvent.change(field, { target: { value: 'Pode confirmar o valor?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() =>
        expect(screen.getByRole('log').textContent).toContain('Pode confirmar o valor?'),
    );
});

it('informa quando não há conexão disponível', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const { transport } = createWhatsAppDevTransport('official', true);
    render(
        <RequestInformationButton
            request={request}
            transport={transport.conversation!}
            connections={async () => []}
        />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Solicitar informação' }));
    expect(await screen.findByText(/Nenhuma conexão de WhatsApp disponível/)).toBeDefined();
});
