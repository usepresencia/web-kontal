// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SessionExpiredPage from './page';

const open = async (motivo?: string) => {
    const replace = vi.fn();
    vi.stubGlobal('location', { ...window.location, replace });
    render(await SessionExpiredPage({ searchParams: Promise.resolve({ motivo }) }));
    return replace;
};

describe('sessão expirada', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        document.body.innerHTML = '';
    });

    it('segue sozinha para o login quando a sessão acabou', async () => {
        const replace = await open();
        expect(replace).toHaveBeenCalledWith('/api/auth/login');
        expect(screen.getByRole('link', { name: 'entre de novo' }).getAttribute('href')).toBe(
            '/api/auth/login',
        );
    });

    it('espera o clique quando a API recusou o acesso', async () => {
        const replace = await open('recusada');
        expect(replace).not.toHaveBeenCalled();
        expect(screen.getByRole('link', { name: 'Entrar de novo' }).getAttribute('href')).toBe(
            '/api/auth/login',
        );
    });
});
