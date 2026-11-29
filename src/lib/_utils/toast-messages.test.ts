import { describe, expect, it } from 'vitest';
import { partySuccess, SUCCESS } from './toast-messages';

describe('SUCCESS', () => {
    it('segue o padrão do web-presencia: título curto sem ponto e frase terminada em "com sucesso."', () => {
        for (const { title, message } of Object.values(SUCCESS)) {
            expect(title.endsWith('.')).toBe(false);
            expect(message.endsWith('com sucesso.')).toBe(true);
        }
    });
});

describe('partySuccess', () => {
    it('nomeia o papel do cadastro: cliente, fornecedor ou os dois', () => {
        expect(partySuccess('CLIENT', 'created')).toEqual({
            title: 'Cadastro criado',
            message: 'O cliente foi criado com sucesso.',
        });
        expect(partySuccess('SUPPLIER', 'updated')).toEqual({
            title: 'Cadastro atualizado',
            message: 'O fornecedor foi atualizado com sucesso.',
        });
        expect(partySuccess('BOTH', 'deleted')).toEqual({
            title: 'Cadastro excluído',
            message: 'O cliente ou fornecedor foi excluído com sucesso.',
        });
    });
});
