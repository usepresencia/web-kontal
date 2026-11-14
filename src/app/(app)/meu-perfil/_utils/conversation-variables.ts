import {
    templateVariables,
    type MessageTemplate,
    type TemplateVariable,
    type VariableField,
} from '@/lib/api/schemas/whatsapp-template';

export interface VariableContext {
    recipientName: string;
    recipientPhone: string;
    title: string;
    detail: string;
    ownerFirstName?: string;
    companyName?: string;
}

/** Valor do campo do Kontal indicado, tirado do contexto da solicitação. */
function fieldValue(field: VariableField, context: VariableContext): string {
    const values: Partial<Record<VariableField, string | undefined>> = {
        RECIPIENT_NAME: context.recipientName,
        RECIPIENT_PHONE: context.recipientPhone,
        REQUEST_TITLE: context.title,
        REQUEST_DETAIL: context.detail,
        OWNER_FIRST_NAME: context.ownerFirstName,
        COMPANY_NAME: context.companyName,
    };
    // Os campos de título só existem nos lembretes; na solicitação ficam vazios.
    return values[field] ?? '';
}

/** Valor da variável: o texto fixo ou o campo do Kontal, caindo no valor alternativo quando o campo está vazio. */
function resolveVariable(variable: TemplateVariable | undefined, context: VariableContext): string {
    if (!variable || variable.source === 'MANUAL') return '';
    if (variable.source === 'FIXED') return variable.value?.trim() ?? '';
    return fieldValue(variable.source, context).trim() || variable.fallback?.trim() || '';
}

/** Valores das variáveis do template conforme o mapeamento do cadastro. */
export function prefillVariables(
    template: MessageTemplate,
    context: VariableContext,
): Record<number, string> {
    return Object.fromEntries(
        templateVariables(template.bodyText).map((number, index) => [
            number,
            resolveVariable(template.variables?.[index], context),
        ]),
    );
}

/** Indica se toda variável do template tem origem definida, sem preenchimento manual. */
export function isFullyMapped(template: MessageTemplate): boolean {
    const variables = template.variables ?? [];
    return templateVariables(template.bodyText).every((_, index) => {
        const variable = variables[index];
        if (!variable || variable.source === 'MANUAL') return false;
        return variable.source !== 'FIXED' || !!variable.value?.trim();
    });
}

/** Corpo do template com as variáveis trocadas pelos valores informados. */
export function fillTemplate(template: MessageTemplate, values: Record<number, string>): string {
    return template.bodyText.replace(/\{\{(\d+)\}\}/g, (match, n) => values[Number(n)] || match);
}
