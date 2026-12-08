import { describe, expect, it } from 'vitest';
import { NAV_SECTIONS, visibleSections } from './navigation';

const section = (title: string) => NAV_SECTIONS.find(item => item.title === title);

describe('NAV_SECTIONS', () => {
    it('reúne empresas, clientes e fornecedores e plano de contas em Plataforma', () => {
        expect(section('Cadastros')).toBeUndefined();
        expect(section('Plataforma')?.items.map(item => item.title)).toEqual([
            'Empresas',
            'Clientes e fornecedores',
            'Plano de contas',
        ]);
    });

    it('lista as movimentações do banco em Operações', () => {
        expect(section('Operações')?.items.map(item => item.href)).toContain(
            '/operacoes/movimentacoes',
        );
    });

    it('usa rotas semânticas, sem as antigas', () => {
        const hrefs = NAV_SECTIONS.flatMap(item => item.items.map(entry => entry.href));
        expect(hrefs).toContain('/operacoes/transacoes');
        expect(hrefs).toContain('/operacoes/parcelamentos');
        expect(hrefs).toContain('/cadastros/plano-de-contas');
        expect(hrefs.some(href => /baixas|series|configuracoes\/planos/.test(href))).toBe(false);
    });

    it('mantém Empresas exclusivo do administrador e os cadastros acessíveis aos demais', () => {
        const items = (admin: boolean) =>
            visibleSections(admin)
                .find(item => item.title === 'Plataforma')
                ?.items.map(item => item.href);
        expect(items(true)).toEqual([
            '/plataforma/empresas',
            '/cadastros/clientes-fornecedores',
            '/cadastros/plano-de-contas',
        ]);
        expect(items(false)).toEqual([
            '/cadastros/clientes-fornecedores',
            '/cadastros/plano-de-contas',
        ]);
        expect(section('Plataforma')?.items).toHaveLength(3);
    });

    it('notificações ficam no sininho, fora da sidebar', () => {
        expect(NAV_SECTIONS.flatMap(section => section.items.map(item => item.href))).not.toContain(
            '/notificacoes',
        );
    });

    it('Minha empresa sai da navegação principal e fica dentro do perfil', () => {
        const hrefs = visibleSections(false).flatMap(item => item.items.map(entry => entry.href));
        expect(hrefs).not.toContain('/configuracoes/minha-empresa');
    });
});
