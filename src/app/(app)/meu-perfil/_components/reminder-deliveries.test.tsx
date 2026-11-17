// @vitest-environment jsdom
import { loadReminderDeliveriesAction } from '@/actions/reminders';
import type { ReminderDeliveriesPage } from '@/lib/api/schemas/reminder';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ReminderDeliveries } from './reminder-deliveries';

vi.mock('@/actions/reminders', () => ({ loadReminderDeliveriesAction: vi.fn() }));

const item = (n: number, status: 'SENT' | 'SCHEDULED', desc: string) => ({
    id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    titleDescription: desc,
    kind: 'PAYABLE' as const,
    timing: 'BEFORE' as const,
    days: 3,
    recipientLabel: 'Cesar Pisa',
    channel: 'WHATSAPP' as const,
    status,
    at: '2026-11-12T11:00:00.000Z',
});
const initial: ReminderDeliveriesPage = {
    items: [item(1, 'SENT', 'Aluguel do escritório'), item(2, 'SCHEDULED', 'Licença de software')],
    page: 1,
    pageSize: 10,
    total: 2,
};
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

it('lista os envios com canal, destinatário e estado', () => {
    render(<ReminderDeliveries initial={initial} />);
    expect(screen.getByText('Aluguel do escritório')).toBeDefined();
    expect(screen.getAllByText('WhatsApp')).toHaveLength(2);
    expect(screen.getByText('Enviado')).toBeDefined();
    expect(screen.getByText('Agendado')).toBeDefined();
});

it('filtra por estado e mostra o resultado', async () => {
    vi.mocked(loadReminderDeliveriesAction).mockResolvedValue({
        ...initial,
        items: [item(1, 'SENT', 'Aluguel do escritório')],
        total: 1,
    });
    render(<ReminderDeliveries initial={initial} />);
    fireEvent.click(screen.getByRole('button', { name: 'Enviados' }));
    await waitFor(() => expect(loadReminderDeliveriesAction).toHaveBeenCalledWith('SENT', 1));
    await waitFor(() => expect(screen.queryByText('Licença de software')).toBeNull());
    expect(screen.getByRole('button', { name: 'Enviados' }).getAttribute('aria-pressed')).toBe(
        'true',
    );
});

it('mostra a mensagem de vazio quando o filtro não tem envios', async () => {
    vi.mocked(loadReminderDeliveriesAction).mockResolvedValue({ ...initial, items: [], total: 0 });
    render(<ReminderDeliveries initial={initial} />);
    fireEvent.click(screen.getByRole('button', { name: 'Falhou' }));
    expect(await screen.findByText('Nenhum envio neste filtro.')).toBeDefined();
});

it('pagina pelo servidor', async () => {
    vi.mocked(loadReminderDeliveriesAction).mockResolvedValue({
        ...initial,
        page: 2,
        total: 25,
    });
    render(<ReminderDeliveries initial={{ ...initial, total: 25 }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
    await waitFor(() => expect(loadReminderDeliveriesAction).toHaveBeenCalledWith(null, 2));
});

it('mostra o rótulo vindo da API, inclusive para o pedido de consentimento', () => {
    render(
        <ReminderDeliveries
            initial={{
                ...initial,
                items: [
                    { ...item(1, 'SENT', 'Mensalidade'), label: 'Conta a receber · título criado' },
                    {
                        ...item(2, 'SENT', ''),
                        titleDescription: null,
                        kind: null,
                        timing: null,
                        days: null,
                        label: 'Pedido de consentimento',
                    },
                ],
            }}
        />,
    );
    expect(screen.getByText('Conta a receber · título criado')).toBeDefined();
    expect(screen.getByText('Pedido de consentimento')).toBeDefined();
    expect(screen.queryByText('Título removido')).toBeNull();
});

it('mostra o motivo da falha abaixo do envio', () => {
    render(
        <ReminderDeliveries
            initial={{
                ...initial,
                items: [
                    {
                        ...item(1, 'SENT', 'Mensalidade'),
                        status: 'FAILED',
                        label: 'Conta a receber · vence em 3 dias',
                        failureReason:
                            'O template lembrete usa o link de pagamento no botão, mas este título não tem cobrança.',
                    },
                ],
            }}
        />,
    );
    expect(
        screen.getByText(
            'O template lembrete usa o link de pagamento no botão, mas este título não tem cobrança.',
        ),
    ).toBeDefined();
});
