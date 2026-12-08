import { BusyProvider } from '@/lib/_components/busy-provider';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/actions/session', () => ({ logoutAction: vi.fn() }));

const { default: NoEnvironmentPage } = await import('./page');

describe('empresa sem ambiente', () => {
    it('explica o motivo e oferece voltar para o login', () => {
        const html = renderToStaticMarkup(
            <BusyProvider>
                <NoEnvironmentPage />
            </BusyProvider>,
        );
        expect(html).toContain('Empresa sem ambiente');
        expect(html).toContain('type="submit"');
        expect(html).toContain('Voltar para o login');
    });
});
