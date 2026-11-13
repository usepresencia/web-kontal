import type { MessageTemplate, TemplateVariable } from '@/lib/api/schemas/whatsapp-template';
import { expect, it } from 'vitest';
import { isFullyMapped, prefillVariables } from './conversation-variables';

const context = { recipientName: 'Ana', recipientPhone: '1190', title: 'Pix', detail: '' };
const template = (variables: TemplateVariable[]): MessageTemplate => ({
    id: '1',
    name: 't',
    language: 'pt_BR',
    category: 'UTILITY',
    status: 'APPROVED',
    bodyText: '{{1}} {{2}} {{3}}',
    headerFormat: null,
    headerText: null,
    footerText: null,
    buttons: [],
    variables,
});

it('preenche com o campo, o texto fixo e o valor alternativo quando o campo está vazio', () => {
    const values = prefillVariables(
        template([
            { source: 'RECIPIENT_NAME' },
            { source: 'FIXED', value: ' https://kontal.test ' },
            { source: 'REQUEST_DETAIL', fallback: 'sem detalhes' },
        ]),
        context,
    );
    expect(values).toEqual({ 1: 'Ana', 2: 'https://kontal.test', 3: 'sem detalhes' });
});

it('considera mapeado só quando toda variável tem origem e o texto fixo tem valor', () => {
    const mapped = [
        { source: 'RECIPIENT_NAME' },
        { source: 'REQUEST_TITLE' },
    ] as TemplateVariable[];
    expect(isFullyMapped(template([...mapped, { source: 'REQUEST_DETAIL' }]))).toBe(true);
    expect(isFullyMapped(template([...mapped, { source: 'MANUAL' }]))).toBe(false);
    expect(isFullyMapped(template([...mapped, { source: 'FIXED', value: ' ' }]))).toBe(false);
    expect(isFullyMapped(template(mapped))).toBe(false);
});

it('usa o nome da empresa e do dono quando o contexto os traz', () => {
    const withCompany = { ...context, ownerFirstName: 'Carlos', companyName: 'Kontal Demo' };
    expect(
        prefillVariables(
            template([
                { source: 'OWNER_FIRST_NAME' },
                { source: 'COMPANY_NAME' },
                { source: 'RECIPIENT_NAME' },
            ]),
            withCompany,
        ),
    ).toEqual({ 1: 'Carlos', 2: 'Kontal Demo', 3: 'Ana' });
});

it('campos de título não existem na solicitação e caem no valor alternativo', () => {
    expect(
        prefillVariables(
            template([
                { source: 'TITLE_DESCRIPTION', fallback: 'sua conta' },
                { source: 'TITLE_AMOUNT' },
                { source: 'TITLE_DUE_DATE', fallback: 'em breve' },
            ]),
            context,
        ),
    ).toEqual({ 1: 'sua conta', 2: '', 3: 'em breve' });
});
