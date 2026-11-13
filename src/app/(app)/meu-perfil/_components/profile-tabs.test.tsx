// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ProfileTabs } from './profile-tabs';

vi.mock('next/link', () => ({
    default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
}));
afterEach(cleanup);

it('a aba de notificações se chama Configurações e abre a mesma seção', () => {
    render(<ProfileTabs section="empresa" />);
    const tab = screen.getByRole('link', { name: 'Configurações' });
    expect(tab.getAttribute('href')).toBe('/meu-perfil?secao=notificacoes');
    expect(screen.queryByRole('link', { name: 'Notificações' })).toBeNull();
});

it('marca Configurações como a aba atual na seção de notificações', () => {
    render(<ProfileTabs section="notificacoes" />);
    expect(screen.getByRole('link', { name: 'Configurações' }).getAttribute('aria-current')).toBe(
        'page',
    );
});

it('mantém as outras abas', () => {
    render(<ProfileTabs section="empresa" />);
    for (const name of ['Empresa', 'Dados pessoais', 'WhatsApp', 'Usuários'])
        expect(screen.getByRole('link', { name })).toBeDefined();
});
