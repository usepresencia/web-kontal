// @vitest-environment jsdom
import type { MessageTemplate } from '@/lib/api/schemas/whatsapp-template';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { WhatsAppTemplateCard } from './whatsapp-template-card';

type UsageOption = { value: 'invitation' | 'notification'; label: string; disabled: boolean };

afterEach(cleanup);

const template = (overrides: Partial<MessageTemplate> = {}): MessageTemplate => ({
    id: '123456',
    name: 'aviso',
    language: 'pt_BR',
    category: 'UTILITY',
    status: 'APPROVED',
    bodyText: 'Olá {{1}}',
    headerFormat: null,
    headerText: null,
    footerText: null,
    buttons: [],
    ...overrides,
});

const show = (item: MessageTemplate, usageOptions: UsageOption[] = []) =>
    render(
        <WhatsAppTemplateCard
            template={item}
            pending={false}
            usageOptions={usageOptions}
            selectedUsage=""
            onEdit={vi.fn()}
            onDuplicate={vi.fn()}
            onRemove={vi.fn()}
            onBind={vi.fn()}
        />,
    );

it('avisa quando alguma variável do template não foi mapeada', () => {
    show(template({ variables: [{ source: 'MANUAL' }] }));
    expect(screen.getByText('Variáveis sem mapeamento')).toBeDefined();
});

it('não avisa quando todas as variáveis têm origem ou o template não tem variáveis', () => {
    show(template({ variables: [{ source: 'RECIPIENT_NAME' }] }));
    expect(screen.queryByText('Variáveis sem mapeamento')).toBeNull();
    cleanup();
    show(template({ bodyText: 'Sem variáveis' }));
    expect(screen.queryByText('Variáveis sem mapeamento')).toBeNull();
});

it('o campo "Usar em" abre ao clicar em qualquer ponto e fecha ao clicar de novo ou com Escape', async () => {
    show(template(), [{ value: 'invitation', label: 'Convites', disabled: false }]);
    const usage = screen.getByRole('button', { name: 'Uso do template aviso' });
    fireEvent.click(usage);
    expect(await screen.findByRole('option', { name: 'Convites' })).toBeDefined();
    fireEvent.click(usage);
    await waitFor(() => expect(screen.queryByRole('option', { name: 'Convites' })).toBeNull());
    fireEvent.click(usage);
    expect(await screen.findByRole('option', { name: 'Convites' })).toBeDefined();
    fireEvent.keyDown(usage, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('option', { name: 'Convites' })).toBeNull());
});

it('lista o uso incompatível desabilitado', () => {
    show(template(), [{ value: 'invitation', label: 'Convites', disabled: true }]);
    fireEvent.click(screen.getByRole('button', { name: 'Uso do template aviso' }));
    expect((screen.getByRole('option', { name: 'Convites' }) as HTMLButtonElement).disabled).toBe(
        true,
    );
});
