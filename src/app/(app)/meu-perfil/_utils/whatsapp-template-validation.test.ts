import { expect, it } from 'vitest';
import { checkTemplateForm, type TemplateFormValues } from './whatsapp-template-validation';

const base: TemplateFormValues = {
    name: 'aviso',
    body: 'Olá {{1}}',
    auth: false,
    isEvolution: false,
    variables: [1],
    step: 'form',
    examples: {},
    buttons: [],
    headerMode: 'NONE',
};
const check = (patch: Partial<TemplateFormValues>) => checkTemplateForm({ ...base, ...patch });

it('valida o nome, o corpo e a sequência das variáveis', () => {
    expect(check({ name: 'Aviso' })).toMatchObject({
        error: expect.stringContaining('minúsculas'),
    });
    expect(check({ body: '  ' })).toMatchObject({ error: 'Informe o corpo da mensagem.' });
    expect(check({ variables: [2] })).toMatchObject({ error: expect.stringContaining('{{1}}') });
});

it('na API oficial passa pela etapa de exemplos antes de enviar', () => {
    expect(check({})).toEqual({ next: 'examples' });
    expect(check({ step: 'examples' })).toMatchObject({
        error: expect.stringContaining('exemplo'),
    });
    expect(check({ step: 'examples', examples: { 1: 'Ana' } })).toBeNull();
});

it('na Evolution dispensa exemplos e limita os botões', () => {
    expect(check({ isEvolution: true })).toBeNull();
    expect(
        check({
            isEvolution: true,
            buttons: [
                { type: 'QUICK_REPLY', text: 'Sim' },
                { type: 'URL', text: 'Site', link: 'ACTION_LINK' },
            ],
        }),
    ).toMatchObject({ error: expect.stringContaining('sem misturar') });
    expect(
        check({
            isEvolution: true,
            headerMode: 'VIDEO',
            buttons: [{ type: 'QUICK_REPLY', text: 'Sim' }],
        }),
    ).toMatchObject({ error: expect.stringContaining('vídeo e PDF') });
});

it('templates de autenticação não exigem corpo nem exemplos', () => {
    expect(check({ auth: true, body: '', variables: [] })).toBeNull();
});

it('botão Abrir site precisa do link escolhido', () => {
    expect(check({ buttons: [{ type: 'URL', text: 'Abrir' }] })).toEqual({
        error: 'Escolha o link do botão Abrir site.',
    });
    expect(
        check({
            buttons: [{ type: 'URL', text: 'Abrir', link: 'ACTION_LINK' }],
            step: 'examples',
            examples: { 1: 'Ana' },
        }),
    ).toBeNull();
});
