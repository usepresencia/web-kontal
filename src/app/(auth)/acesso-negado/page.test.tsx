import { BusyProvider } from '@/lib/_components/busy-provider';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/actions/session', () => ({ logoutAction: vi.fn() }));

const { default: AccessDeniedPage } = await import('./page');

describe('acesso negado', () => {
    it('oferece sair, para entrar com outra conta', () => {
        const html = renderToStaticMarkup(
            <BusyProvider>
                <AccessDeniedPage />
            </BusyProvider>,
        );
        expect(html).toContain('<form');
        expect(html).toContain('type="submit"');
        expect(html).toContain('Sair');
    });
});
