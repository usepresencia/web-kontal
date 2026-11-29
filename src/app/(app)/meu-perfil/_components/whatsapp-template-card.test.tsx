// @vitest-environment jsdom
import type { MessageTemplate } from '@/lib/api/schemas/whatsapp-template';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { TemplateUsage } from '../_utils/template-usage';
import { WhatsAppTemplateCard } from './whatsapp-template-card';

type UsageOption = { value: TemplateUsage; label: string; disabled: boolean };
const onBind = vi.fn();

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

const show = (
    item: MessageTemplate,
    usageOptions: UsageOption[] = [],
    selectedUsages: TemplateUsage[] = [],
) =>
    render(
        <WhatsAppTemplateCard
            template={item}
            pending={false}
            usageOptions={usageOptions}
            selectedUsages={selectedUsages}
            onEdit={vi.fn()}
            onDuplicate={vi.fn()}
            onRemove={vi.fn()}
            onBind={onBind}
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

const options: UsageOption[] = [
    { value: 'invitation', label: 'Convite de usuário', disabled: false },
    { value: 'title_created', label: 'Título criado', disabled: false },
    { value: 'consent', label: 'Pedido de consentimento', disabled: true },
];
const box = (name: string) => screen.getByRole('checkbox', { name }) as HTMLButtonElement;

it('o "Usar em" marca os usos vinculados e desabilita os que o template não atende', () => {
    show(template(), options, ['invitation', 'title_created']);
    const usage = screen.getByRole('button', { name: 'Uso do template aviso' });
    expect(usage.textContent).toContain('Convite de usuário, Título criado');
    fireEvent.click(usage);
    expect(box('Convite de usuário').getAttribute('aria-checked')).toBe('true');
    expect(box('Título criado').getAttribute('aria-checked')).toBe('true');
    expect(box('Pedido de consentimento').disabled).toBe(true);
});

it('marcar vincula o uso e desmarcar desvincula, um uso de cada vez', async () => {
    onBind.mockClear();
    show(template(), options, ['invitation']);
    fireEvent.click(screen.getByRole('button', { name: 'Uso do template aviso' }));
    fireEvent.click(box('Título criado'));
    await waitFor(() => expect(onBind).toHaveBeenCalledWith('title_created', true));
    fireEvent.click(box('Convite de usuário'));
    await waitFor(() => expect(onBind).toHaveBeenCalledWith('invitation', false));
});

it('uso vinculado que o template deixou de atender ainda pode ser desmarcado', () => {
    show(template(), options, ['consent']);
    fireEvent.click(screen.getByRole('button', { name: 'Uso do template aviso' }));
    expect(box('Pedido de consentimento').disabled).toBe(false);
});
