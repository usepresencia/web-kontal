// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SessionExpiredPage from './page';

const open = async (motivo?: string, returnTo?: string) => {
    const replace = vi.fn();
    vi.stubGlobal('location', { ...window.location, replace });
    render(await SessionExpiredPage({ searchParams: Promise.resolve({ motivo, returnTo }) }));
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

    it.each([undefined, 'recusada'])('volta à página em que estava (%s)', async motivo => {
        await open(motivo, '/convites/abc');
        expect(screen.getByRole('link', { name: /entre|Entrar/i }).getAttribute('href')).toBe(
            '/api/auth/login?returnTo=%2Fconvites%2Fabc',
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
