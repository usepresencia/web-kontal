// @vitest-environment jsdom
import type { TemplateVariable } from '@/lib/api/schemas/whatsapp-template';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { WhatsAppTemplateVariableMapping } from './whatsapp-template-variable-mapping';

afterEach(cleanup);

const BODY = 'Olá, {{1}}! Seja bem-vindo ao Kontal. Veja {{2}}.';
const onChange = vi.fn();

function Harness({ initial = {} }: { initial?: Record<number, TemplateVariable> }) {
    const [mappings, setMappings] = useState(initial);
    return (
        <WhatsAppTemplateVariableMapping
            body={BODY}
            variables={[1, 2]}
            mappings={mappings}
            onChange={(number, variable) => {
                onChange(number, variable);
                setMappings(current => ({ ...current, [number]: variable }));
            }}
        />
    );
}

const header = (number: number) =>
    screen
        .getAllByRole('button', { expanded: undefined })
        .find(
            button => button.getAttribute('aria-controls') === `variable-panel-${number}`,
        ) as HTMLElement;

it('mostra o trecho de cada variável, abre só a primeira e resume as demais', () => {
    render(<Harness initial={{ 2: { source: 'FIXED', value: 'https://kontal.test' } }} />);
    expect(screen.getByText(/“Olá, \{\{1\}\}! Seja/)).toBeDefined();
    expect(header(1).getAttribute('aria-expanded')).toBe('true');
    expect(header(2).getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByText('Valor fixo: “https://kontal.test”')).toBeDefined();
    expect(screen.getAllByRole('radio', { name: 'Buscar no Kontal' })).toHaveLength(1);
    expect(screen.getAllByRole('combobox', { name: /Campo da variável/ })).toHaveLength(1);
    expect(screen.getAllByPlaceholderText('Nenhum campo escolhido')).toHaveLength(1);
});

it('mantém um só item expandido: abrir outro fecha o atual e clicar de novo recolhe', () => {
    render(<Harness />);
    fireEvent.click(header(2));
    expect(header(1).getAttribute('aria-expanded')).toBe('false');
    expect(header(2).getAttribute('aria-expanded')).toBe('true');
    expect(screen.queryByRole('combobox', { name: 'Campo da variável 1' })).toBeNull();
    expect(screen.getByRole('combobox', { name: 'Campo da variável 2' })).toBeDefined();
    fireEvent.click(header(2));
    expect(screen.queryByRole('combobox', { name: /Campo da variável/ })).toBeNull();
});

it('pagina as variáveis de três em três e abre a primeira da nova página', () => {
    const many = [1, 2, 3, 4, 5];
    render(
        <WhatsAppTemplateVariableMapping
            body="{{1}} {{2}} {{3}} {{4}} {{5}}"
            variables={many}
            mappings={{}}
            onChange={vi.fn()}
        />,
    );
    expect(screen.queryByRole('button', { name: 'Página 2' })).not.toBeNull();
    expect(screen.queryAllByRole('group')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
    expect(screen.queryAllByRole('group')).toHaveLength(2);
    expect(header(4).getAttribute('aria-expanded')).toBe('true');
});

it('abre ao clicar no input e filtra as variáveis enquanto digita', () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Campo da variável 1' });
    fireEvent.click(input);
    expect(screen.getByRole('button', { name: 'Destinatário' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Solicitação' })).toBeDefined();
    fireEvent.change(input, { target: { value: 'tele' } });
    expect(screen.queryByRole('button', { name: 'Nome' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Telefone' }));
    expect(onChange).toHaveBeenLastCalledWith(1, {
        source: 'RECIPIENT_PHONE',
        fallback: undefined,
    });
    expect((input as HTMLInputElement).value).toBe('Telefone');
    expect(screen.getAllByText('Trocar campo')).toHaveLength(1);
});

it('mostra o X com o dropdown aberto: limpa o texto digitado e depois o campo escolhido', () => {
    render(<Harness initial={{ 1: { source: 'RECIPIENT_NAME' } }} />);
    const input = screen.getByRole('combobox', { name: 'Campo da variável 1' }) as HTMLInputElement;
    expect(screen.queryByRole('button', { name: 'Limpar campo' })).toBeNull();
    fireEvent.click(input);
    fireEvent.change(input, { target: { value: 'tele' } });
    fireEvent.click(screen.getByRole('button', { name: 'Limpar campo' }));
    expect(input.value).toBe('');
    expect(screen.getByRole('button', { name: 'Telefone' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Limpar campo' }));
    expect(onChange).toHaveBeenLastCalledWith(1, { source: 'MANUAL', fallback: undefined });
});

it('abre ao clicar em qualquer ponto da linha e fecha ao clicar de novo ou com Escape', async () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Campo da variável 1' });
    fireEvent.click(screen.getAllByText('Escolher campo')[0]);
    expect(screen.getByRole('button', { name: 'Destinatário' })).toBeDefined();
    fireEvent.click(input);
    expect(screen.queryByRole('button', { name: 'Destinatário' })).toBeNull();
    fireEvent.click(input);
    expect(screen.getByRole('button', { name: 'Destinatário' })).toBeDefined();
    fireEvent.keyDown(input, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Destinatário' })).toBeNull());
});

it('escolhe o primeiro resultado com Enter', () => {
    render(<Harness />);
    fireEvent.click(header(2));
    const input = screen.getByRole('combobox', { name: 'Campo da variável 2' });
    fireEvent.change(input, { target: { value: 'assun' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(2, { source: 'REQUEST_TITLE', fallback: undefined });
});

it('recolhe uma categoria pelo cabeçalho', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Campo da variável 1' }));
    expect(screen.getByRole('button', { name: 'Assunto' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Solicitação' }));
    expect(screen.queryByRole('button', { name: 'Assunto' })).toBeNull();
});

it('troca para um valor escrito e pede o texto', () => {
    render(<Harness />);
    fireEvent.click(header(2));
    fireEvent.click(screen.getByRole('radio', { name: 'Valor fixo' }));
    fireEvent.change(screen.getByLabelText('Valor'), { target: { value: 'https://kontal.test' } });
    expect(onChange).toHaveBeenLastCalledWith(2, {
        source: 'FIXED',
        value: 'https://kontal.test',
    });
});

it('abre o valor alternativo em um dropdown e grava o texto digitado', () => {
    render(<Harness initial={{ 1: { source: 'RECIPIENT_NAME' } }} />);
    expect(screen.getAllByText(/Em caso de variável ausente ou vazia/)).toHaveLength(1);
    expect(screen.queryByLabelText('Valor alternativo')).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: 'valor alternativo.' })[0]);
    const field = screen.getByLabelText('Valor alternativo');
    fireEvent.change(field, { target: { value: 'cliente' } });
    expect(onChange).toHaveBeenLastCalledWith(1, { source: 'RECIPIENT_NAME', fallback: 'cliente' });
    expect(screen.getByText('“cliente”', { exact: false })).toBeDefined();
    fireEvent.change(field, { target: { value: '' } });
    expect(onChange).toHaveBeenLastCalledWith(1, { source: 'RECIPIENT_NAME', fallback: null });
});

it('oferece as categorias Empresa e Título com as fontes novas', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Campo da variável 1' }));
    expect(screen.getByRole('button', { name: 'Empresa' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Primeiro nome do dono' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Nome da empresa' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Título' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Descrição do título' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Valor do título' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Vencimento do título' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Nome da empresa' }));
    expect(onChange).toHaveBeenLastCalledWith(1, { source: 'COMPANY_NAME', fallback: undefined });
});

it('mostra o e-mail entre os campos do destinatário e grava a escolha', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('combobox', { name: 'Campo da variável 1' }));
    const recipient = screen.getByRole('button', { name: 'Destinatário' }).parentElement!;
    fireEvent.click(within(recipient).getByRole('button', { name: 'E-mail' }));
    expect(onChange).toHaveBeenLastCalledWith(1, {
        source: 'RECIPIENT_EMAIL',
        fallback: undefined,
    });
});
