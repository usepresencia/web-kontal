import { describe, expect, it } from 'vitest';
import {
    VARIABLE_FIELD_GROUPS,
    VARIABLE_FIELD_LABELS,
    VARIABLE_SOURCES,
    templateDraftSchema,
    templatePageSchema,
} from './whatsapp-template';

const template = (source: string) => ({
    id: '1234567890',
    name: 'kontal_cobranca',
    language: 'pt_BR',
    category: 'UTILITY',
    status: 'APPROVED',
    bodyText: 'Olá, {{1}}! Pague aqui: {{2}} . Obrigado.',
    headerFormat: null,
    headerText: null,
    footerText: null,
    buttons: [],
    variables: [{ source: 'RECIPIENT_NAME' }, { source }],
});
const page = (source: string) => ({
    items: [template(source)],
    page: 1,
    pageSize: 10,
    total: 1,
    bindings: [],
});

describe('fonte de variável do link de pagamento', () => {
    it('o template de cobrança provisionado pela API é aceito na listagem', () => {
        expect(templatePageSchema.safeParse(page('PAYMENT_LINK')).success).toBe(true);
    });

    it('aceita o template de cobrança com botão de URL dinâmica, como a API o cria', () => {
        const payload = {
            ...page('TITLE_DUE_DATE'),
            items: [
                {
                    ...template('TITLE_DUE_DATE'),
                    buttons: [
                        {
                            type: 'URL',
                            text: 'Pagar agora',
                            url: 'https://kontal.test/pagar/{{1}}',
                        },
                    ],
                },
            ],
        };
        expect(templatePageSchema.safeParse(payload).success).toBe(true);
    });

    it('aceita bindings de qualquer finalidade retornados pela API (como consent, charge e lembretes)', () => {
        const payload = {
            ...page('PAYMENT_LINK'),
            bindings: [
                {
                    purpose: 'consent',
                    templateId: '1234567890',
                    name: 'kontal_consentimento',
                    language: 'pt_BR',
                },
                {
                    purpose: 'charge',
                    templateId: '1234567890',
                    name: 'kontal_cobranca',
                    language: 'pt_BR',
                },
            ],
        };
        expect(templatePageSchema.safeParse(payload).success).toBe(true);
    });

    it('aceita os usos de cada template, calculados pela API', () => {
        const payload = {
            ...page('RECIPIENT_NAME'),
            items: [{ ...template('RECIPIENT_NAME'), purposes: ['notification'] }],
        };
        expect(templatePageSchema.parse(payload).items[0].purposes).toEqual(['notification']);
    });

    it('o e-mail do destinatário e o link de acesso aparecem no seletor, com rótulo', () => {
        expect(templatePageSchema.safeParse(page('RECIPIENT_EMAIL')).success).toBe(true);
        expect(templatePageSchema.safeParse(page('ACTION_LINK')).success).toBe(true);
        expect(VARIABLE_FIELD_LABELS.RECIPIENT_EMAIL).toBe('E-mail');
        expect(VARIABLE_FIELD_LABELS.ACTION_LINK).toBe('Link de acesso');
        expect(
            VARIABLE_FIELD_GROUPS.find(group => group.label === 'Destinatário')?.fields,
        ).toContain('RECIPIENT_EMAIL');
        expect(VARIABLE_FIELD_GROUPS.flatMap(group => group.fields)).toContain('ACTION_LINK');
    });

    it('continua recusando fonte desconhecida', () => {
        expect(templatePageSchema.safeParse(page('OUTRA')).success).toBe(false);
    });

    it('aparece no seletor do editor, com rótulo, no grupo Cobrança', () => {
        expect(VARIABLE_SOURCES).toContain('PAYMENT_LINK');
        expect(VARIABLE_FIELD_LABELS.PAYMENT_LINK).toBe('Link de pagamento');
        expect(VARIABLE_FIELD_GROUPS.find(group => group.label === 'Cobrança')?.fields).toEqual([
            'PAYMENT_LINK',
        ]);
    });
});

describe('botão de site com link do Kontal', () => {
    const draft = (button: unknown) => ({
        name: 'aviso',
        language: 'pt_BR',
        category: 'UTILITY',
        bodyText: 'Olá',
        bodyExamples: [],
        buttons: [button],
    });
    it('o rascunho leva o link e não aceita endereço digitado', () => {
        expect(
            templateDraftSchema.safeParse(
                draft({ type: 'URL', text: 'Abrir', link: 'ACTION_LINK' }),
            ).success,
        ).toBe(true);
        expect(
            templateDraftSchema.safeParse(
                draft({ type: 'URL', text: 'Abrir', url: 'https://x.test' }),
            ).success,
        ).toBe(false);
        expect(templateDraftSchema.safeParse(draft({ type: 'URL', text: 'Abrir' })).success).toBe(
            false,
        );
    });
    it('a listagem traz a URL do app e o link', () => {
        const payload = {
            ...page('RECIPIENT_NAME'),
            items: [
                {
                    ...template('RECIPIENT_NAME'),
                    buttons: [
                        {
                            type: 'URL',
                            text: 'Abrir',
                            url: 'https://k.test/{{1}}',
                            link: 'ACTION_LINK',
                        },
                    ],
                },
            ],
        };
        expect(templatePageSchema.parse(payload).items[0].buttons[0]).toMatchObject({
            link: 'ACTION_LINK',
        });
    });
});
