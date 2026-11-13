// @vitest-environment jsdom
import {
    deleteReminderRuleAction,
    loadReminderTemplatesAction,
    saveReminderRuleAction,
} from '@/actions/reminders';
import type { ReminderRule } from '@/lib/api/schemas/reminder';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReminderRulesPanel } from './reminder-rules-panel';

vi.mock('@/actions/reminders', () => ({
    saveReminderRuleAction: vi.fn(),
    deleteReminderRuleAction: vi.fn(),
    loadReminderTemplatesAction: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const rule = (n: number, partial: Partial<ReminderRule>): ReminderRule => ({
    id: id(n),
    kind: 'PAYABLE',
    timing: 'BEFORE',
    days: 3,
    isActive: true,
    templateId: null,
    ...partial,
});
const RULES: ReminderRule[] = [
    rule(1, { kind: 'PAYABLE', timing: 'BEFORE', days: 3 }),
    rule(2, { kind: 'PAYABLE', timing: 'ON_DUE', days: 0 }),
    rule(3, { kind: 'RECEIVABLE', timing: 'BEFORE', days: 7 }),
    rule(4, { kind: 'RECEIVABLE', timing: 'BEFORE', days: 3 }),
    rule(5, { kind: 'RECEIVABLE', timing: 'ON_DUE', days: 0 }),
    rule(6, { kind: 'RECEIVABLE', timing: 'AFTER', days: 3 }),
    rule(7, { kind: 'RECEIVABLE', timing: 'AFTER', days: 7, isActive: false }),
];

beforeEach(() => {
    vi.mocked(saveReminderRuleAction).mockResolvedValue({ ok: true });
    vi.mocked(deleteReminderRuleAction).mockResolvedValue({ ok: true });
    vi.mocked(loadReminderTemplatesAction).mockResolvedValue([
        { id: 'tpl-1', name: 'lembrete_vencimento', bodyText: 'Olá, {{1}}! Vence em {{4}}.' },
        { id: 'tpl-2', name: 'vencimento_curto', bodyText: '{{1}}: {{2}} vence {{4}}.' },
    ]);
});
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

const payable = () => screen.getByRole('region', { name: 'Contas a pagar' });
const receivable = () => screen.getByRole('region', { name: 'Contas a receber' });
/** Cabeçalho que expande ou recolhe o card do tipo de conta. */
const sectionHeader = (scope: HTMLElement) => within(scope).getAllByRole('button')[0];
const openSection = (scope: HTMLElement) => fireEvent.click(sectionHeader(scope));
const header = (scope: HTMLElement, text: string) =>
    within(scope).getByRole('button', { name: new RegExp(text) });

it('mostra as regras como frases, sem número negativo', () => {
    render(<ReminderRulesPanel rules={RULES} />);
    expect(header(payable(), '3 dias antes do vencimento')).toBeDefined();
    expect(header(payable(), 'No dia do vencimento')).toBeDefined();
    expect(
        within(receivable()).getAllByText(/antes do vencimento|após o vencimento/).length,
    ).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/-\d+ dias?/);
});

it('começa com os dois cards abertos, lado a lado em duas colunas', () => {
    const { container } = render(<ReminderRulesPanel rules={RULES} />);
    expect(sectionHeader(payable()).getAttribute('aria-expanded')).toBe('true');
    expect(sectionHeader(receivable()).getAttribute('aria-expanded')).toBe('true');
    expect(container.firstElementChild?.className).toContain('md:grid-cols-2');
});

it('cada card expande e recolhe sem afetar o outro', () => {
    render(<ReminderRulesPanel rules={RULES} />);
    openSection(receivable());
    expect(sectionHeader(receivable()).getAttribute('aria-expanded')).toBe('false');
    expect(sectionHeader(payable()).getAttribute('aria-expanded')).toBe('true');
    expect(within(receivable()).queryByText('7 dias antes do vencimento')).toBeNull();
    openSection(receivable());
    expect(sectionHeader(receivable()).getAttribute('aria-expanded')).toBe('true');
    openSection(payable());
    expect(sectionHeader(payable()).getAttribute('aria-expanded')).toBe('false');
    expect(sectionHeader(receivable()).getAttribute('aria-expanded')).toBe('true');
});

it('diz quem recebe cada tipo e quantas regras tem', () => {
    render(<ReminderRulesPanel rules={RULES} />);
    expect(within(payable()).getByText('Quem recebe: você, dono da empresa')).toBeDefined();
    expect(within(receivable()).getByText('Quem recebe: o cliente, dono do título')).toBeDefined();
    expect(within(payable()).getByText('2 regras')).toBeDefined();
    expect(within(receivable()).getByText('5 regras')).toBeDefined();
});

it('abre só a primeira de cada coluna e mantém uma expandida por vez', () => {
    render(<ReminderRulesPanel rules={RULES} />);
    const first = header(payable(), '3 dias antes do vencimento');
    const second = header(payable(), 'No dia do vencimento');
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(second.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(second);
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(second.getAttribute('aria-expanded')).toBe('true');
});

it('pagina as regras de três em três e abre a primeira da nova página', () => {
    render(<ReminderRulesPanel rules={RULES} />);
    expect(within(receivable()).queryByText('7 dias após o vencimento')).toBeNull();
    fireEvent.click(within(receivable()).getByRole('button', { name: 'Página 2' }));
    expect(within(receivable()).getByText('7 dias após o vencimento')).toBeDefined();
    const next = header(receivable(), '3 dias após o vencimento');
    expect(next.getAttribute('aria-expanded')).toBe('true');
    expect(within(payable()).queryByRole('button', { name: 'Página 2' })).toBeNull();
});

it('no dia do vencimento não pede os dias', () => {
    render(<ReminderRulesPanel rules={RULES} />);
    fireEvent.click(header(payable(), 'No dia do vencimento'));
    expect(within(payable()).queryByLabelText('Dias')).toBeNull();
    fireEvent.click(header(payable(), '3 dias antes do vencimento'));
    expect((within(payable()).getByLabelText('Dias') as HTMLInputElement).value).toBe('3');
});

it('liga e desliga a regra pelo interruptor', async () => {
    render(<ReminderRulesPanel rules={RULES} />);
    fireEvent.click(within(payable()).getByRole('switch', { name: 'Regra 1 ativa' }));
    await waitFor(() =>
        expect(saveReminderRuleAction).toHaveBeenCalledWith({ id: id(1), isActive: false }),
    );
});

it('grava os dias ao sair do campo', async () => {
    render(<ReminderRulesPanel rules={RULES} />);
    const days = within(payable()).getByLabelText('Dias');
    fireEvent.change(days, { target: { value: '5' } });
    fireEvent.blur(days);
    await waitFor(() =>
        expect(saveReminderRuleAction).toHaveBeenCalledWith({
            id: id(1),
            timing: 'BEFORE',
            days: 5,
        }),
    );
});

it('trocar para no dia do vencimento zera os dias', async () => {
    render(<ReminderRulesPanel rules={RULES} />);
    fireEvent.click(within(payable()).getByRole('button', { name: 'Momento' }));
    fireEvent.click(await screen.findByRole('option', { name: 'no dia do vencimento' }));
    await waitFor(() =>
        expect(saveReminderRuleAction).toHaveBeenCalledWith({
            id: id(1),
            timing: 'ON_DUE',
            days: 0,
        }),
    );
});

it('remove a regra aberta', async () => {
    render(<ReminderRulesPanel rules={RULES} />);
    fireEvent.click(within(payable()).getByRole('button', { name: 'Remover regra' }));
    await waitFor(() => expect(deleteReminderRuleAction).toHaveBeenCalledWith(id(1)));
});

it('adiciona uma regra nova no tipo da coluna', async () => {
    render(<ReminderRulesPanel rules={RULES} />);
    fireEvent.click(within(payable()).getByRole('button', { name: 'Adicionar regra' }));
    await waitFor(() =>
        expect(saveReminderRuleAction).toHaveBeenCalledWith({
            kind: 'PAYABLE',
            timing: 'BEFORE',
            days: 1,
        }),
    );
});

it('desabilita o adicionar ao chegar em cinco regras do tipo', () => {
    render(<ReminderRulesPanel rules={RULES} />);
    expect(
        (
            within(payable()).getByRole('button', {
                name: 'Adicionar regra',
            }) as HTMLButtonElement
        ).disabled,
    ).toBe(false);
    expect(
        (
            within(receivable()).getByRole('button', {
                name: 'Adicionar regra',
            }) as HTMLButtonElement
        ).disabled,
    ).toBe(true);
});

it('oferece só os templates compatíveis e mostra a prévia do escolhido', async () => {
    render(<ReminderRulesPanel rules={RULES} />);
    const trigger = await within(payable()).findByRole('button', { name: 'Template da mensagem' });
    await waitFor(() => expect(loadReminderTemplatesAction).toHaveBeenCalledWith('BEFORE'));
    fireEvent.click(trigger);
    const options = await screen.findAllByRole('option');
    expect(options.map(option => option.textContent)).toEqual([
        'Template padrão',
        'lembrete_vencimento',
        'vencimento_curto',
    ]);
    fireEvent.click(screen.getByRole('option', { name: 'vencimento_curto' }));
    await waitFor(() =>
        expect(saveReminderRuleAction).toHaveBeenCalledWith({ id: id(1), templateId: 'tpl-2' }),
    );
    expect(within(payable()).getByText('{{1}}: {{2}} vence {{4}}.')).toBeDefined();
});

it('voltar para o template padrão limpa a escolha', async () => {
    render(
        <ReminderRulesPanel
            rules={[rule(1, { kind: 'PAYABLE', timing: 'BEFORE', days: 3, templateId: 'tpl-1' })]}
        />,
    );
    const trigger = await within(payable()).findByRole('button', { name: 'Template da mensagem' });
    await waitFor(() => expect(trigger.textContent).toContain('lembrete_vencimento'));
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('option', { name: 'Template padrão' }));
    await waitFor(() =>
        expect(saveReminderRuleAction).toHaveBeenCalledWith({ id: id(1), templateId: null }),
    );
});

it('o seletor de template pesquisa em tempo real', async () => {
    render(<ReminderRulesPanel rules={RULES} />);
    const trigger = await within(payable()).findByRole('button', { name: 'Template da mensagem' });
    await waitFor(() => expect(loadReminderTemplatesAction).toHaveBeenCalled());
    fireEvent.click(trigger);
    fireEvent.change(await screen.findByPlaceholderText('Buscar template…'), {
        target: { value: 'curto' },
    });
    const names = screen.getAllByRole('option').map(option => option.textContent);
    expect(names).toEqual(['Template padrão', 'vencimento_curto']);
    fireEvent.change(screen.getByPlaceholderText('Buscar template…'), { target: { value: 'zzz' } });
    expect(screen.getByText(/Nenhum resultado/)).toBeDefined();
});

describe('modo de simulação do WhatsApp', () => {
    afterEach(() => vi.unstubAllEnvs());

    it('lista os templates do WhatsApp de desenvolvimento, sem chamar a API', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        render(<ReminderRulesPanel rules={RULES} />);
        fireEvent.click(
            await within(payable()).findByRole('button', { name: 'Template da mensagem' }),
        );
        await waitFor(
            () => {
                const names = screen.getAllByRole('option').map(option => option.textContent);
                expect(names).toContain('lembrete_vencimento');
                expect(names).toContain('aviso_atraso');
                expect(names).not.toContain('solicitar_informacao');
            },
            { timeout: 4000 },
        );
        expect(loadReminderTemplatesAction).not.toHaveBeenCalled();
    });

    it('escolher um template da simulação não grava na API', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        render(<ReminderRulesPanel rules={RULES} />);
        fireEvent.click(
            await within(payable()).findByRole('button', { name: 'Template da mensagem' }),
        );
        fireEvent.click(
            await screen.findByRole('option', { name: 'lembrete_vencimento' }, { timeout: 4000 }),
        );
        expect(await within(payable()).findByText(/O título \{\{2\}\}/)).toBeDefined();
        expect(saveReminderRuleAction).not.toHaveBeenCalledWith(
            expect.objectContaining({ templateId: expect.any(String) }),
        );
    });
});

describe('layout do cabeçalho e da regra', () => {
    it('a contagem fica junto do título, à esquerda', () => {
        render(<ReminderRulesPanel rules={RULES} />);
        const title = within(payable()).getByText('Contas a pagar');
        const count = within(payable()).getByText('2 regras');
        expect(count.parentElement).toBe(title.parentElement);
    });

    it('Adicionar regra fica na linha de "Quem recebe", à direita, abaixo do chevron', () => {
        render(<ReminderRulesPanel rules={RULES} />);
        const add = within(payable()).getByRole('button', { name: 'Adicionar regra' });
        const chevron = within(payable()).getByRole('button', { name: 'Recolher' });
        const recipient = within(payable()).getByText('Quem recebe: você, dono da empresa');
        expect(add.parentElement).toBe(recipient.parentElement);
        expect(add.parentElement).not.toBe(chevron.parentElement);
        expect(
            chevron.compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
        expect(add.parentElement?.className).toContain('justify-between');
    });

    it('a linha do "Quem recebe" tem a mesma altura com o card aberto e fechado', () => {
        render(<ReminderRulesPanel rules={RULES} />);
        const row = () =>
            within(payable()).getByText('Quem recebe: você, dono da empresa').parentElement!;
        const open = row().className;
        expect(open).toMatch(/\bh-7\b/);
        fireEvent.click(within(payable()).getByRole('button', { name: 'Recolher' }));
        expect(row().className).toBe(open);
    });

    it('o chevron também expande e recolhe o card, e o adicionar some quando recolhido', () => {
        render(<ReminderRulesPanel rules={RULES} />);
        fireEvent.click(within(payable()).getByRole('button', { name: 'Recolher' }));
        expect(sectionHeader(payable()).getAttribute('aria-expanded')).toBe('false');
        expect(within(payable()).queryByRole('button', { name: 'Adicionar regra' })).toBeNull();
        fireEvent.click(within(payable()).getByRole('button', { name: 'Expandir' }));
        expect(sectionHeader(payable()).getAttribute('aria-expanded')).toBe('true');
    });

    it('Remover regra fica alinhado à direita', () => {
        render(<ReminderRulesPanel rules={RULES} />);
        const remove = within(payable()).getByRole('button', { name: 'Remover regra' });
        expect(remove.parentElement?.className).toContain('justify-end');
    });
});
