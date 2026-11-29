import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AccessErrorPage from './page';

const render = async (motivo?: string) =>
    renderToStaticMarkup(await AccessErrorPage({ searchParams: Promise.resolve({ motivo }) }));

describe('erro de acesso', () => {
    it.each([
        ['login', 'Não foi possível entrar'],
        ['indisponivel', 'O Kontal está indisponível'],
        ['<script>', 'Não foi possível entrar'],
    ])('explica o motivo %s e espera o clique', async (motivo, title) => {
        const html = await render(motivo);
        expect(html).toContain(title);
        expect(html).toContain('href="/api/auth/login"');
        expect(html).toContain('Entrar de novo');
        expect(html).not.toContain('<script');
        expect(html).not.toContain('refresh');
    });
});

describe('falha ao sair', () => {
    it('diz que a sessão continua e oferece voltar', async () => {
        const html = await render('saida');
        expect(html).toContain('Não foi possível sair');
        expect(html).toContain('Voltar ao Kontal');
        expect(html).not.toContain('Entrar de novo');
    });
});
