import { z } from 'zod';
import { pageSchema } from './page';
export const VARIABLE_SOURCES = [
    'MANUAL',
    'RECIPIENT_NAME',
    'RECIPIENT_PHONE',
    'REQUEST_TITLE',
    'REQUEST_DETAIL',
    'FIXED',
    'OWNER_FIRST_NAME',
    'COMPANY_NAME',
    'TITLE_DESCRIPTION',
    'TITLE_AMOUNT',
    'TITLE_DUE_DATE',
    'PAYMENT_LINK',
    'RECIPIENT_EMAIL',
    'ACTION_LINK',
    'COUNTERPARTY_ROLE',
    'COUNTERPARTY_NAME',
] as const;
type VariableSource = (typeof VARIABLE_SOURCES)[number];
/** Campos do Kontal que podem preencher uma variável, agrupados como no seletor do editor. */
export type VariableField = Exclude<VariableSource, 'MANUAL' | 'FIXED'>;
export const VARIABLE_FIELD_GROUPS: { label: string; fields: VariableField[] }[] = [
    { label: 'Destinatário', fields: ['RECIPIENT_NAME', 'RECIPIENT_PHONE', 'RECIPIENT_EMAIL'] },
    { label: 'Solicitação', fields: ['REQUEST_TITLE', 'REQUEST_DETAIL'] },
    { label: 'Empresa', fields: ['OWNER_FIRST_NAME', 'COMPANY_NAME'] },
    { label: 'Título', fields: ['TITLE_DESCRIPTION', 'TITLE_AMOUNT', 'TITLE_DUE_DATE'] },
    { label: 'Outra parte do título', fields: ['COUNTERPARTY_ROLE', 'COUNTERPARTY_NAME'] },
    { label: 'Cobrança', fields: ['PAYMENT_LINK'] },
    { label: 'Acesso', fields: ['ACTION_LINK'] },
];
export const VARIABLE_FIELD_LABELS: Record<VariableField, string> = {
    RECIPIENT_NAME: 'Nome',
    RECIPIENT_PHONE: 'Telefone',
    REQUEST_TITLE: 'Assunto',
    REQUEST_DETAIL: 'Detalhe',
    OWNER_FIRST_NAME: 'Primeiro nome do dono',
    COMPANY_NAME: 'Nome da empresa',
    TITLE_DESCRIPTION: 'Descrição do título',
    TITLE_AMOUNT: 'Valor do título',
    TITLE_DUE_DATE: 'Vencimento do título',
    PAYMENT_LINK: 'Link de pagamento',
    RECIPIENT_EMAIL: 'E-mail',
    ACTION_LINK: 'Link de acesso',
    COUNTERPARTY_ROLE: 'Fornecedor ou Cliente',
    COUNTERPARTY_NAME: 'Nome do fornecedor ou cliente',
};
const templateVariableSchema = z.strictObject({
    source: z.enum(VARIABLE_SOURCES),
    value: z.string().max(1024).nullish(),
    fallback: z.string().max(1024).nullish(),
});
export type TemplateVariable = z.infer<typeof templateVariableSchema>;
export const templateIdSchema = z.union([z.string().regex(/^\d{5,30}$/), z.uuid()]);
/** Campos de link do Kontal que preenchem o botão de site. */
export const LINK_FIELDS = [
    'ACTION_LINK',
    'PAYMENT_LINK',
] as const satisfies readonly VariableField[];
export type LinkField = (typeof LINK_FIELDS)[number];
/** Botão no editor: o de site leva o link do Kontal, escolhido no seletor (vazio até escolher). */
const templateButtonSchema = z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('QUICK_REPLY'), text: z.string().min(1).max(25) }),
    z.strictObject({
        type: z.literal('URL'),
        text: z.string().min(1).max(25),
        link: z.enum(LINK_FIELDS).optional(),
    }),
    z.strictObject({
        type: z.literal('PHONE_NUMBER'),
        text: z.string().min(1).max(25),
        phoneNumber: z.string().regex(/^\+?[1-9]\d{7,14}$/),
    }),
]);
/** Botão de um template já salvo: o de site tem a URL do app com `{{1}}` e o link mapeado. */
const listedButtonSchema = z.discriminatedUnion('type', [
    templateButtonSchema.options[0],
    z.strictObject({
        type: z.literal('URL'),
        text: z.string().min(1).max(25),
        url: z.string().min(1).max(2000),
        link: z.enum(LINK_FIELDS).optional(),
    }),
    templateButtonSchema.options[2],
]);
export const templateDraftSchema = z
    .strictObject({
        name: z
            .string()
            .trim()
            .regex(/^[a-z][a-z0-9_]{0,99}$/),
        language: z.string().regex(/^[a-z]{2,3}(?:_[A-Z]{2,3})?$/),
        category: z.enum(['UTILITY', 'MARKETING', 'AUTHENTICATION']),
        bodyText: z.string().max(1024),
        bodyExamples: z.array(z.string().min(1).max(200)).max(20),
        header: z
            .strictObject({
                format: z.enum(['TEXT', 'IMAGE', 'VIDEO', 'DOCUMENT']),
                text: z.string().max(60).optional(),
                mediaId: z.uuid().optional(),
            })
            .optional(),
        footerText: z.string().max(60).optional(),
        buttons: z.array(templateButtonSchema).max(10),
        securityRecommendation: z.boolean().optional(),
        codeExpirationMinutes: z.number().int().min(1).max(90).optional(),
        variables: z.array(templateVariableSchema).max(20).optional(),
        /** Imagem de prévia do link junto do botão de site (Evolution); ausente vale como ligada. */
        linkPreview: z.boolean().optional(),
    })
    .refine(draft => draft.buttons.every(button => button.type !== 'URL' || button.link), {
        message: 'Escolha o link do botão Abrir site.',
    });
const messageTemplateSchema = z.object({
    id: templateIdSchema,
    name: z.string(),
    language: z.string(),
    category: z.string(),
    status: z.string(),
    bodyText: z.string(),
    headerFormat: z.enum(['TEXT', 'IMAGE', 'VIDEO', 'DOCUMENT']).nullable(),
    headerText: z.string().nullable(),
    footerText: z.string().nullable(),
    buttons: z.array(listedButtonSchema),
    requiresExtraParameters: z.boolean().optional(),
    variables: z.array(templateVariableSchema).optional(),
    linkPreview: z.boolean().optional(),
    /** Usos que o template atende, calculados pela API com o mapeamento. */
    uses: z.array(z.string()).optional(),
    /** Nome antigo de `uses`, de APIs anteriores. */
    purposes: z.array(z.string()).optional(),
});
const bindingSchema = z.object({
    purpose: z.string(),
    templateId: z.string(),
    name: z.string(),
    language: z.string(),
});
export const templatePageSchema = pageSchema(messageTemplateSchema).extend({
    bindings: z.array(bindingSchema),
});
export type MessageTemplate = z.infer<typeof messageTemplateSchema>;
export type TemplateDraft = z.infer<typeof templateDraftSchema>;
export type TemplateButton = z.infer<typeof templateButtonSchema>;
type ListedButton = z.infer<typeof listedButtonSchema>;

/** Botões de um template salvo como o editor os usa: o de site só com o link. */
export function editableButtons(buttons: ListedButton[]): TemplateButton[] {
    return buttons.map(button =>
        button.type === 'URL' ? { type: 'URL', text: button.text, link: button.link } : button,
    );
}
export type TemplatePage = z.infer<typeof templatePageSchema>;
export const TEMPLATE_STATUS_LABELS: Record<string, string> = {
    APPROVED: 'Aprovado',
    READY: 'Pronto para uso',
    PENDING: 'Em análise',
    REJECTED: 'Rejeitado',
    PAUSED: 'Pausado',
    DISABLED: 'Desativado',
    IN_APPEAL: 'Em recurso',
    PENDING_DELETION: 'Remoção pendente',
};
export const TEMPLATE_CATEGORY_LABELS: Record<string, string> = {
    UTILITY: 'Utilidade',
    MARKETING: 'Marketing',
    AUTHENTICATION: 'Autenticação',
};
export function templateVariables(text: string): number[] {
    return [...new Set([...text.matchAll(/\{\{(\d+)\}\}/g)].map(m => Number(m[1])))].sort(
        (a, b) => a - b,
    );
}
