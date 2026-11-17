// @vitest-environment jsdom
import type { TemplateButton } from '@/lib/api/schemas/whatsapp-template';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, it } from 'vitest';
import { WhatsAppTemplateButtons } from './whatsapp-template-buttons';

afterEach(cleanup);

function Harness({ count }: { count: number }) {
    const [buttons, setButtons] = useState<TemplateButton[]>(
        Array.from({ length: count }, (_, i) => ({ type: 'QUICK_REPLY', text: `Opção ${i + 1}` })),
    );
    return <WhatsAppTemplateButtons buttons={buttons} onChange={setButtons} isEvolution={false} />;
}

const header = (index: number) =>
    screen
        .getAllByRole('button')
        .find(button => button.getAttribute('aria-controls') === `button-panel-${index}`)!;

it('lista os botões recolhidos, com texto e tipo no cabeçalho', () => {
    render(<Harness count={2} />);
    expect(screen.getByText('Opção 1')).toBeDefined();
    expect(screen.getAllByText('Resposta rápida')).toHaveLength(2);
    expect(header(0).getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByLabelText('Texto do botão')).toBeNull();
});

it('expande só um botão por vez', () => {
    render(<Harness count={2} />);
    fireEvent.click(header(0));
    expect(screen.getByLabelText('Texto do botão')).toBeDefined();
    fireEvent.click(header(1));
    expect(header(0).getAttribute('aria-expanded')).toBe('false');
    expect(header(1).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getAllByLabelText('Texto do botão')).toHaveLength(1);
});

it('adiciona um botão já expandido e remove pelo cabeçalho', () => {
    render(<Harness count={1} />);
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    expect(screen.getByText('Botão sem texto')).toBeDefined();
    expect(header(1).getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Remover botão 2' }));
    expect(screen.queryByText('Botão sem texto')).toBeNull();
});

it('pagina de três em três e leva ao botão novo na última página', () => {
    render(<Harness count={3} />);
    expect(screen.queryByRole('button', { name: 'Página 2' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    expect(screen.getByRole('button', { name: 'Página 2' })).toBeDefined();
    expect(screen.queryByText('Opção 1')).toBeNull();
    expect(header(3).getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Página 1' }));
    expect(screen.getByText('Opção 1')).toBeDefined();
    expect(header(0).getAttribute('aria-expanded')).toBe('true');
});

it('o botão Abrir site mostra a URL do app fixa e escolhe o link num seletor', () => {
    let latest: TemplateButton[] = [];
    function LinkHarness() {
        const [buttons, setButtons] = useState<TemplateButton[]>([{ type: 'URL', text: 'Pagar' }]);
        latest = buttons;
        return (
            <WhatsAppTemplateButtons buttons={buttons} onChange={setButtons} isEvolution={false} />
        );
    }
    render(<LinkHarness />);
    fireEvent.click(header(0));
    const field = screen.getByRole('combobox', { name: 'Link do botão 1' }) as HTMLInputElement;
    expect(field.readOnly).toBe(true);
    expect(field.value).toBe('https://kontal.web.presencia.com.br/{{1}}');
    fireEvent.click(field);
    expect(screen.queryByRole('button', { name: 'Nome' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Link de pagamento' }));
    expect(latest[0]).toEqual({ type: 'URL', text: 'Pagar', link: 'PAYMENT_LINK' });
    expect(screen.getByText('Preenchido com: Link de pagamento')).toBeDefined();
});
