// @vitest-environment jsdom
import { loadAutoRepliesAction, saveAutoReplyAction } from '@/actions/whatsapp-auto-replies';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AutoRepliesPanel } from './auto-replies-panel';

vi.mock('@/actions/whatsapp-auto-replies', () => ({
    loadAutoRepliesAction: vi.fn(),
    saveAutoReplyAction: vi.fn(),
}));
vi.mock('@/lib/_utils/notify', () => ({ notify: vi.fn() }));

beforeEach(() => {
    vi.mocked(loadAutoRepliesAction).mockResolvedValue([
        { kind: 'ACCEPTED', text: 'Combinado, {{nome}}!', button: 'Parar lembretes' },
        { kind: 'REFUSED', text: 'Tudo bem, {{nome}}!', button: 'Receber lembretes' },
    ]);
    vi.mocked(saveAutoReplyAction).mockResolvedValue({ ok: true });
});
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

it('mostra as duas respostas e o botão que cada uma leva', async () => {
    render(<AutoRepliesPanel />);
    expect(await screen.findByDisplayValue('Combinado, {{nome}}!')).toBeDefined();
    expect(screen.getByDisplayValue('Tudo bem, {{nome}}!')).toBeDefined();
    expect(screen.getByDisplayValue('Parar lembretes')).toBeDefined();
    expect(screen.getByDisplayValue('Receber lembretes')).toBeDefined();
    expect(screen.getAllByText(/{{nome}} e {{empresa}}/)).not.toHaveLength(0);
});

it('salva a resposta editada com o tipo certo', async () => {
    render(<AutoRepliesPanel />);
    const text = (await screen.findByDisplayValue('Combinado, {{nome}}!')) as HTMLTextAreaElement;
    fireEvent.change(text, { target: { value: 'Valeu, {{nome}}!' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Salvar' })[0]);
    await waitFor(() =>
        expect(saveAutoReplyAction).toHaveBeenCalledWith('ACCEPTED', {
            text: 'Valeu, {{nome}}!',
            button: 'Parar lembretes',
        }),
    );
});

it('o botão aceita no máximo 20 caracteres', async () => {
    render(<AutoRepliesPanel />);
    const button = (await screen.findByDisplayValue('Parar lembretes')) as HTMLInputElement;
    expect(button.maxLength).toBe(20);
});

it('o salvar só fica ativo depois de editar', async () => {
    render(<AutoRepliesPanel />);
    await screen.findByDisplayValue('Combinado, {{nome}}!');
    const [first] = screen.getAllByRole('button', { name: 'Salvar' }) as HTMLButtonElement[];
    expect(first.disabled).toBe(true);
    fireEvent.change(screen.getByDisplayValue('Parar lembretes'), { target: { value: 'Parar' } });
    expect(first.disabled).toBe(false);
});
