// @vitest-environment jsdom
import type { AsaasIntegration, PendingSettlement } from '@/lib/api/schemas/asaas';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AsaasIntegrationCard } from './asaas-integration-card';

vi.mock('./asaas-panel', () => ({
    AsaasPanel: () => <div data-testid="painel-asaas">Painel do Asaas</div>,
}));

afterEach(cleanup);

const connected = (overrides: Partial<AsaasIntegration> = {}): AsaasIntegration => ({
    id: '33333333-3333-4333-8333-333333333333',
    environment: 'SANDBOX',
    apiKeyLast4: '1234',
    methods: ['PIX'],
    chargeByDefault: true,
    cashAccountId: '11111111-1111-4111-8111-111111111111',
    status: 'CONNECTED',
    webhookStatus: 'OK',
    simulated: false,
    feeAccountId: null,
    ...overrides,
});
const pendingItem = {
    id: '55555555-5555-4555-8555-555555555555',
    titleId: '66666666-6666-4666-8666-666666666666',
    titleDescription: 'Mensalidade',
    presetId: '44444444-4444-4444-8444-444444444444',
    presetName: 'Vendas',
    reason: 'MISSING_ROLE',
    missingRole: 'interestIncome',
    message: 'x',
    amount: '10.00',
    createdAt: '2026-11-14T10:00:00.000Z',
} as PendingSettlement;
const base = { accounts: [], feeAccounts: [], readiness: [], pending: [] };

describe('AsaasIntegrationCard', () => {
    it('mostra o logo do Asaas, o nome e o estado, com o painel recolhido', () => {
        render(<AsaasIntegrationCard {...base} integration={null} />);
        const logo = screen.getByRole('img', { name: 'Asaas' });
        expect(logo.getAttribute('src')).toContain('/integrations/asaas.png');
        expect(screen.getByText('Não conectado')).toBeDefined();
        expect(screen.queryByTestId('painel-asaas')).toBeNull();
        expect(screen.getByRole('button', { name: /Asaas/ }).getAttribute('aria-expanded')).toBe(
            'false',
        );
    });

    it('expande e recolhe o painel pelo cabeçalho', () => {
        render(<AsaasIntegrationCard {...base} integration={null} />);
        const header = screen.getByRole('button', { name: /Asaas/ });
        fireEvent.click(header);
        expect(screen.getByTestId('painel-asaas')).toBeDefined();
        expect(header.getAttribute('aria-expanded')).toBe('true');
        fireEvent.click(header);
        expect(screen.queryByTestId('painel-asaas')).toBeNull();
    });

    it('integração conectada mostra o ambiente no estado', () => {
        render(<AsaasIntegrationCard {...base} integration={connected()} />);
        expect(screen.getByText(/Conectado · Sandbox/)).toBeDefined();
        render(
            <AsaasIntegrationCard
                {...base}
                integration={connected({ environment: 'PRODUCTION', status: 'ERROR' })}
            />,
        );
        expect(screen.getByText(/Com problema · Produção/)).toBeDefined();
    });

    it('já abre expandido quando há recebimento aguardando correção, e avisa no cabeçalho', () => {
        render(
            <AsaasIntegrationCard {...base} integration={connected()} pending={[pendingItem]} />,
        );
        expect(screen.getByTestId('painel-asaas')).toBeDefined();
        expect(screen.getByText('1 pendência')).toBeDefined();
    });

    it('já abre expandido quando falta conta de juros em algum histórico padrão', () => {
        render(
            <AsaasIntegrationCard
                {...base}
                integration={connected()}
                readiness={[
                    {
                        presetId: pendingItem.presetId,
                        name: 'Vendas',
                        missingRoles: ['interestIncome'],
                    },
                ]}
            />,
        );
        expect(screen.getByTestId('painel-asaas')).toBeDefined();
    });

    it('plural de pendências e marca de simulação no cabeçalho', () => {
        render(
            <AsaasIntegrationCard
                {...base}
                integration={connected({ simulated: true })}
                pending={[
                    pendingItem,
                    { ...pendingItem, id: '77777777-7777-4777-8777-777777777777' },
                ]}
            />,
        );
        expect(screen.getByText('2 pendências')).toBeDefined();
        expect(screen.getByText('Simulação')).toBeDefined();
    });
});
