import { BusyProvider } from '@/lib/_components/busy-provider';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ClosingsList } from './closings-list';

const items = [
    { id: 'a', month: '2026-08', throughDate: '2026-08-31', closingEntryId: null },
    { id: 'b', month: '2026-12', throughDate: '2026-12-31', closingEntryId: 'e1' },
    { id: 'c', month: '2026-09', throughDate: '2026-09-30', closingEntryId: null },
];

const render = (closings: typeof items) =>
    renderToStaticMarkup(
        <BusyProvider>
            <ClosingsList items={closings} />
        </BusyProvider>,
    );
const html = render(items);

describe('ClosingsList', () => {
    it('abre o balancete com o início e o fim do mês fechado', () => {
        expect(html).toContain('href="/relatorios/balancete?start=2026-09-01&amp;end=2026-09-30"');
    });

    it('abre o balanço na data do fechamento anual', () => {
        expect(html).toContain('href="/relatorios/balanco?date=2026-12-31"');
    });

    it('trata dezembro como anual mesmo sem lançamento de apuração', () => {
        const annual = render([
            { id: 'year', month: '2025-12', throughDate: '2025-12-31', closingEntryId: null },
        ]);
        expect(annual).toContain('href="/relatorios/balanco?date=2025-12-31"');
        expect(annual).toContain('Anual');
        expect(annual).not.toContain('/relatorios/balancete');
    });

    it('preserva o último dia de fevereiro em ano bissexto', () => {
        const leap = render([
            {
                id: 'feb',
                month: '2024-02',
                throughDate: '2024-02-29T00:00:00.000Z',
                closingEntryId: null,
            },
        ]);
        expect(leap).toContain('href="/relatorios/balancete?start=2024-02-01&amp;end=2024-02-29"');
    });

    it('usa a lista do padrão, sem tabela, com divisor entre os itens', () => {
        expect(html).not.toContain('<table');
        expect(html).toContain('lucide-lock');
        expect((html.match(/role="separator"/g) ?? []).length).toBe(2);
    });

    it('ordena do mais recente ao mais antigo e marca só o primeiro como último fechamento', () => {
        expect(html.indexOf('12/2026')).toBeLessThan(html.indexOf('09/2026'));
        expect(html.indexOf('09/2026')).toBeLessThan(html.indexOf('08/2026'));
        expect((html.match(/Último fechamento/g) ?? []).length).toBe(1);
    });

    it('mostra o rótulo "Fechado em" antes da data em que o período está travado e se houve apuração', () => {
        expect(html).toContain('31/12/2026');
        expect(html).toContain('Fechado em');
        expect(html.indexOf('Fechado em')).toBeLessThan(html.indexOf('31/12/2026'));
        expect(html).toContain('Com apuração do resultado');
    });
});
