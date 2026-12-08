import { describe, expect, it } from 'vitest';
import { notificationPageSchema, notificationPreferencesSchema } from './notification';

const page = (type: string) => ({
    items: [
        {
            id: '11111111-1111-4111-8111-111111111111',
            title: 'Recebimento do Asaas aguardando correção',
            description: 'Mensalidade',
            type,
            titleId: '22222222-2222-4222-8222-222222222222',
            createdAt: '2026-11-14T10:00:00.000Z',
            readAt: null,
        },
    ],
    page: 1,
    pageSize: 5,
    total: 1,
    unreadCount: 1,
});

describe('notificationPageSchema', () => {
    it('aceita o aviso de recebimento do Asaas aguardando correção', () => {
        expect(notificationPageSchema.safeParse(page('SETTLEMENT_PENDING')).success).toBe(true);
    });

    it('aceita o aviso de movimentação do banco pendente', () => {
        expect(notificationPageSchema.safeParse(page('MOVEMENT_PENDING')).success).toBe(true);
    });

    it.each([
        'RECEIVABLE_DUE',
        'RECEIVABLE_OVERDUE',
        'RECEIVABLE_CREATED',
        'RECEIVABLE_RECEIVED',
        'CONSENT_REQUEST',
    ])('aceita o tipo %s que a API envia na lista', type => {
        expect(notificationPageSchema.safeParse(page(type)).success).toBe(true);
    });

    it('continua recusando tipo desconhecido', () => {
        expect(notificationPageSchema.safeParse(page('OUTRO')).success).toBe(false);
    });
});

describe('notificationPreferencesSchema', () => {
    it('não ganha tipos novos: o aviso de pendência não é configurável', () => {
        const types = [
            'INFO',
            'INVITATION_RECEIVED',
            'INVITATION_ACCEPTED',
            'PAYABLE_DUE',
            'PAYABLE_OVERDUE',
            'PAYABLE_CREATED',
            'PAYABLE_PAID',
        ].map(type => ({ type, inApp: true, email: true, whatsapp: false }));
        expect(notificationPreferencesSchema.safeParse(types).success).toBe(true);
    });
});
