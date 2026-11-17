// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionExpiredRedirect } from './session-expired-redirect';

describe('SessionExpiredRedirect', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('faz a navegação completa até a rota que encerra a sessão', () => {
        const replace = vi.fn();
        vi.stubGlobal('location', { ...window.location, replace });
        render(<SessionExpiredRedirect />);
        expect(replace).toHaveBeenCalledWith('/api/session/expired');
        expect(screen.getByRole('link', { name: 'entre de novo' }).getAttribute('href')).toBe(
            '/api/session/expired',
        );
    });
});
