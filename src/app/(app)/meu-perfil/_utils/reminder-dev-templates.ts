import type { ReminderTemplate } from '@/lib/api/schemas/reminder';
import { templateVariables, type MessageTemplate } from '@/lib/api/schemas/whatsapp-template';
import { createWhatsAppDevTemplates } from './whatsapp-dev-templates';
import { isWhatsAppDevMode } from './whatsapp-preview';

const PAGE_SIZE = 100;

/** Espelha a regra da API: utilidade pronta, quatro variáveis em sequência e nada variável no cabeçalho. */
export function isReminderCompatible(
    template: Pick<MessageTemplate, 'status' | 'category' | 'bodyText' | 'headerText'>,
): boolean {
    const variables = templateVariables(template.bodyText);
    return (
        ['APPROVED', 'READY'].includes(template.status) &&
        template.category === 'UTILITY' &&
        variables.length === 4 &&
        variables.every((number, index) => number === index + 1) &&
        templateVariables(template.headerText ?? '').length === 0
    );
}

/** Templates compatíveis do WhatsApp de simulação; fora do desenvolvimento não há nenhum. */
export async function loadDevReminderTemplates(): Promise<ReminderTemplate[]> {
    if (!isWhatsAppDevMode()) return [];
    const result = await createWhatsAppDevTemplates('META').list({
        page: 1,
        pageSize: PAGE_SIZE,
        search: '',
        status: 'ALL',
    });
    if (!result.ok) return [];
    return result.data.items
        .filter(isReminderCompatible)
        .map(({ id, name, bodyText }) => ({ id, name, bodyText }));
}
