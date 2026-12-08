import { describe, expect, it } from 'vitest';
import { formatWhatsAppBody } from './whatsapp-text-format';

describe('formatWhatsAppBody', () => {
    it('sem cabeçalho, a primeira linha é o título em negrito', () => {
        const [title, intro] = formatWhatsAppBody('Olá, Ana!\nSegue o lembrete:', false);
        expect(title).toEqual([{ text: 'Olá, Ana!', bold: true, italic: false }]);
        expect(intro).toEqual([{ text: 'Segue o lembrete:', bold: false, italic: false }]);
    });

    it('com cabeçalho, o corpo não ganha título', () => {
        expect(formatWhatsAppBody('Olá, Ana!', true)[0][0].bold).toBe(false);
    });

    it('aplica o negrito e o itálico marcados no texto', () => {
        const [, item] = formatWhatsAppBody('Título\n• *Valor:* _R$ 1,00_', false);
        expect(item).toEqual([
            { text: '• ', bold: false, italic: false },
            { text: 'Valor:', bold: true, italic: false },
            { text: ' ', bold: false, italic: false },
            { text: 'R$ 1,00', bold: false, italic: true },
        ]);
    });
});
