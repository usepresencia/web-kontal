// @vitest-environment jsdom
import {
    connectAsaasAction,
    disconnectAsaasAction,
    reconnectAsaasWebhookAction,
    testAsaasAction,
    updateAsaasAction,
} from '@/actions/asaas';
import type { AsaasIntegration, PendingSettlement } from '@/lib/api/schemas/asaas';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AsaasPanel } from './asaas-panel';

vi.mock('@/actions/asaas', () => ({
    connectAsaasAction: vi.fn(),
    updateAsaasAction: vi.fn(),
    testAsaasAction: vi.fn(),
    reconnectAsaasWebhookAction: vi.fn(),
    disconnectAsaasAction: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));

const accounts = [
    { value: '11111111-1111-4111-8111-111111111111', label: '1.1.01 Banco Asaas' },
    { value: '22222222-2222-4222-8222-222222222222', label: '1.1.02 Caixa' },
];
const feeAccounts = [
    { value: '44444444-4444-4444-8444-444444444444', label: '4.1.05 Tarifas bancárias' },
    { value: '55555555-5555-4555-8555-555555555555', label: '4.1.06 Despesas financeiras' },
];
const SECRET = '$aact_hmlg_chave-muito-secreta-1234';

const connected = (overrides: Partial<AsaasIntegration> = {}): AsaasIntegration => ({
    id: '33333333-3333-4333-8333-333333333333',
    environment: 'SANDBOX',
    apiKeyLast4: '1234',
    methods: ['PIX', 'BOLETO'],
    chargeByDefault: true,
    cashAccountId: accounts[0].value,
    status: 'CONNECTED',
    webhookStatus: 'OK',
    simulated: false,
    feeAccountId: null,
    ...overrides,
});

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

async function pickAccount(label: string) {
    fireEvent.click(screen.getByRole('button', { name: 'Conta do Asaas' }));
    fireEvent.click(await screen.findByRole('option', { name: label }));
}

describe('AsaasPanel sem integração', () => {
    it('explica o que a integração faz e não traz dica sobre a chave de API', () => {
        render(
            <AsaasPanel
                integration={null}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={[]}
            />,
        );
        expect(
            screen.getByText(/Conecte a sua conta do Asaas para cobrar seus clientes/),
        ).toBeDefined();
        expect(screen.getByText('Link de pagamento enviado ao cliente')).toBeDefined();
        expect(screen.getByText('Baixa automática quando o cliente paga')).toBeDefined();
        expect(screen.queryByText(/Você encontra a chave/)).toBeNull();
        expect(document.body.textContent ?? '').not.toMatch(/criptografad|não aparece de novo/i);
    });

    it('só conecta com chave, meio e conta; depois mostra só os 4 últimos caracteres', async () => {
        vi.mocked(connectAsaasAction).mockResolvedValue({ ok: true, data: connected() });
        render(
            <AsaasPanel
                integration={null}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={[]}
            />,
        );
        const connect = screen.getByRole('button', { name: 'Conectar Asaas' });
        expect((connect as HTMLButtonElement).disabled).toBe(true);
        fireEvent.change(screen.getByLabelText('Chave de API'), { target: { value: SECRET } });
        fireEvent.click(screen.getByRole('checkbox', { name: /PIX/ }));
        await pickAccount('1.1.01 Banco Asaas');
        expect((connect as HTMLButtonElement).disabled).toBe(false);
        fireEvent.click(connect);
        await waitFor(() =>
            expect(connectAsaasAction).toHaveBeenCalledWith({
                apiKey: SECRET,
                environment: 'SANDBOX',
                methods: ['PIX'],
                chargeByDefault: false,
                cashAccountId: accounts[0].value,
            }),
        );
        expect(await screen.findByText(/Conectado/)).toBeDefined();
        expect(screen.getByText(/1234/)).toBeDefined();
        expect(document.body.textContent).not.toContain('chave-muito-secreta');
    });

    it('com webhook manual mostra a URL e o token para colar no Asaas', async () => {
        vi.mocked(connectAsaasAction).mockResolvedValue({
            ok: true,
            data: connected({
                webhookStatus: 'MANUAL',
                webhook: { url: 'https://api.kontal.test/hook', token: 'token-manual-123' },
            }),
        });
        render(
            <AsaasPanel
                integration={null}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={[]}
            />,
        );
        fireEvent.change(screen.getByLabelText('Chave de API'), { target: { value: SECRET } });
        fireEvent.click(screen.getByRole('checkbox', { name: /Boleto/ }));
        await pickAccount('1.1.02 Caixa');
        fireEvent.click(screen.getByRole('button', { name: 'Conectar Asaas' }));
        expect(await screen.findByText('https://api.kontal.test/hook')).toBeDefined();
        expect(screen.getByText('token-manual-123')).toBeDefined();
    });

    it('o token do webhook manual continua na tela depois que a página é atualizada', async () => {
        vi.mocked(connectAsaasAction).mockResolvedValue({
            ok: true,
            data: connected({
                webhookStatus: 'MANUAL',
                webhook: { url: 'https://api.kontal.test/hook', token: 'token-manual-123' },
            }),
        });
        const { rerender } = render(
            <AsaasPanel
                integration={null}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={[]}
            />,
        );
        fireEvent.change(screen.getByLabelText('Chave de API'), { target: { value: SECRET } });
        fireEvent.click(screen.getByRole('checkbox', { name: /PIX/ }));
        await pickAccount('1.1.01 Banco Asaas');
        fireEvent.click(screen.getByRole('button', { name: 'Conectar Asaas' }));
        await screen.findByText('token-manual-123');
        // A revalidação do servidor traz a integração sem o token (ele só existe nesta resposta).
        rerender(
            <AsaasPanel
                integration={connected({ webhookStatus: 'MANUAL' })}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={[]}
            />,
        );
        expect(screen.getByText('token-manual-123')).toBeDefined();
        expect(screen.getByText('https://api.kontal.test/hook')).toBeDefined();
    });

    it('mostra o erro da API sem conectar', async () => {
        vi.mocked(connectAsaasAction).mockResolvedValue({
            ok: false,
            message: 'Chave do Asaas inválida.',
        });
        render(
            <AsaasPanel
                integration={null}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={[]}
            />,
        );
        fireEvent.change(screen.getByLabelText('Chave de API'), { target: { value: SECRET } });
        fireEvent.click(screen.getByRole('checkbox', { name: /PIX/ }));
        await pickAccount('1.1.01 Banco Asaas');
        fireEvent.click(screen.getByRole('button', { name: 'Conectar Asaas' }));
        expect(await screen.findByRole('alert')).toBeDefined();
        expect(screen.getByRole('alert').textContent).toContain('Chave do Asaas inválida.');
    });
});

describe('AsaasPanel conectado', () => {
    it('mostra o estado e testa a conexão', async () => {
        vi.mocked(testAsaasAction).mockResolvedValue({
            ok: true,
            data: connected({ status: 'ERROR' }),
        });
        render(
            <AsaasPanel
                integration={connected()}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={[]}
            />,
        );
        expect(screen.getByText(/Sandbox/)).toBeDefined();
        expect(screen.getByText(/1234/)).toBeDefined();
        fireEvent.click(screen.getByRole('button', { name: 'Testar conexão' }));
        await waitFor(() => expect(testAsaasAction).toHaveBeenCalled());
        expect(await screen.findByText(/Com problema/)).toBeDefined();
    });

    it('salva a mudança de meios e do padrão de cobrança', async () => {
        vi.mocked(updateAsaasAction).mockResolvedValue({ ok: true, data: connected() });
        render(
            <AsaasPanel
                integration={connected()}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={[]}
            />,
        );
        const save = screen.getByRole('button', { name: 'Salvar alterações' });
        expect((save as HTMLButtonElement).disabled).toBe(true);
        fireEvent.click(screen.getByRole('checkbox', { name: /Cartão de crédito/ }));
        fireEvent.click(screen.getByRole('switch', { name: 'Gerar cobrança por padrão' }));
        fireEvent.click(save);
        await waitFor(() =>
            expect(updateAsaasAction).toHaveBeenCalledWith({
                methods: ['PIX', 'BOLETO', 'CREDIT_CARD'],
                chargeByDefault: false,
            }),
        );
    });

    it('reconecta o webhook', async () => {
        vi.mocked(reconnectAsaasWebhookAction).mockResolvedValue({ ok: true, data: connected() });
        render(
            <AsaasPanel
                integration={connected()}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={[]}
            />,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Reconectar webhook' }));
        await waitFor(() => expect(reconnectAsaasWebhookAction).toHaveBeenCalled());
    });

    it('remove só depois de confirmar', async () => {
        vi.mocked(disconnectAsaasAction).mockResolvedValue({ ok: true });
        render(
            <AsaasPanel
                integration={connected()}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={[]}
            />,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Remover integração' }));
        expect(disconnectAsaasAction).not.toHaveBeenCalled();
        const dialog = await screen.findByRole('alertdialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Remover' }));
        await waitFor(() => expect(disconnectAsaasAction).toHaveBeenCalled());
        expect(await screen.findByRole('button', { name: 'Conectar Asaas' })).toBeDefined();
    });

    it('avisa os históricos padrão sem a conta de juros recebidos', () => {
        render(
            <AsaasPanel
                integration={connected()}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[
                    {
                        presetId: '44444444-4444-4444-8444-444444444444',
                        name: 'Vendas',
                        missingRoles: ['interestIncome'],
                    },
                ]}
                pending={[]}
            />,
        );
        const warning = screen.getByRole('status');
        expect(warning.textContent).toContain('Vendas');
        expect(warning.textContent).toContain('juros recebidos');
        expect(
            within(warning)
                .getByRole('link', { name: /Históricos padrão/ })
                .getAttribute('href'),
        ).toBe('/cadastros/plano-de-contas?aba=presets');
    });

    it('lista os recebimentos pendentes com o link do título', () => {
        const pending: PendingSettlement[] = [
            {
                id: '55555555-5555-4555-8555-555555555555',
                titleId: '66666666-6666-4666-8666-666666666666',
                titleDescription: 'Mensalidade',
                presetId: '44444444-4444-4444-8444-444444444444',
                presetName: 'Vendas',
                reason: 'MISSING_ROLE',
                missingRole: 'interestIncome',
                message: 'Falta a conta de juros',
                amount: '1025.00',
                createdAt: '2026-11-14T10:00:00.000Z',
            },
        ];
        render(
            <AsaasPanel
                integration={connected()}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={pending}
            />,
        );
        const link = screen.getByRole('link', { name: /Mensalidade/ });
        expect(link.getAttribute('href')).toBe(
            '/operacoes/titulos/66666666-6666-4666-8666-666666666666',
        );
        expect(screen.getByText(/Falta uma conta no histórico padrão/)).toBeDefined();
    });

    it('avisa quando o Asaas é simulado', () => {
        render(
            <AsaasPanel
                integration={connected({ simulated: true })}
                accounts={accounts}
                feeAccounts={feeAccounts}
                readiness={[]}
                pending={[]}
            />,
        );
        expect(screen.getByText(/Simulação ativa/)).toBeDefined();
    });

    describe('conta de tarifas', () => {
        const FEE = feeAccounts[0].value;
        const panel = (integration = connected()) =>
            render(
                <AsaasPanel
                    integration={integration}
                    accounts={accounts}
                    feeAccounts={feeAccounts}
                    readiness={[]}
                    pending={[]}
                />,
            );
        const pickFee = async (label: string) => {
            fireEvent.click(screen.getByRole('button', { name: 'Conta de tarifas do banco' }));
            fireEvent.click(await screen.findByRole('option', { name: label }));
        };

        it('sem conta configurada mostra "Nenhuma" e explica o efeito', () => {
            panel();
            expect(
                screen.getByRole('button', { name: 'Conta de tarifas do banco' }).textContent,
            ).toContain('Nenhuma');
            expect(screen.getByText(/lança sozinho as tarifas do Asaas/)).toBeDefined();
        });

        it('mostra a conta atual e só habilita salvar ao trocar', () => {
            panel(connected({ feeAccountId: FEE }));
            expect(
                screen.getByRole('button', { name: 'Conta de tarifas do banco' }).textContent,
            ).toContain('4.1.05 Tarifas bancárias');
            const save = screen.getByRole('button', { name: 'Salvar alterações' });
            expect((save as HTMLButtonElement).disabled).toBe(true);
        });

        it('escolher a conta envia só o campo alterado', async () => {
            vi.mocked(updateAsaasAction).mockResolvedValue({ ok: true, data: connected() });
            panel();
            await pickFee('4.1.05 Tarifas bancárias');
            fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
            await waitFor(() =>
                expect(updateAsaasAction).toHaveBeenCalledWith({ feeAccountId: FEE }),
            );
        });

        it('limpar a conta envia null', async () => {
            vi.mocked(updateAsaasAction).mockResolvedValue({ ok: true, data: connected() });
            panel(connected({ feeAccountId: FEE }));
            await pickFee('Nenhuma');
            fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
            await waitFor(() =>
                expect(updateAsaasAction).toHaveBeenCalledWith({ feeAccountId: null }),
            );
        });
    });
});
