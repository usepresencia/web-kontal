// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import ErrorPage from './error';

afterEach(() => vi.unstubAllGlobals());

it('recarrega a página inteira ao tentar de novo', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    render(<ErrorPage error={new Error()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(reload).toHaveBeenCalledOnce();
});

it('registra o identificador do erro, sem a mensagem', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = Object.assign(new Error('dado sensível'), { digest: '123' });
    render(<ErrorPage error={error} />);
    expect(log).toHaveBeenCalledWith('Falha ao abrir a tela: 123');
    log.mockRestore();
});
