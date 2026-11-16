import { templateVariables, type MessageTemplate } from '@/lib/api/schemas/whatsapp-template';

/** Usos de template que o dono escolhe no painel; os demais vínculos são feitos pelo Kontal. */
export type TemplateUsage = 'invitation' | 'notification';

/** Indica se o vínculo devolvido pela API é de um uso escolhido no painel. */
export function isTemplateUsage(purpose: string | undefined): purpose is TemplateUsage {
    return purpose === 'invitation' || purpose === 'notification';
}

/** Mesma regra de `compatibleTemplate` na API para convites e notificações. */
export function fitsUsage(
    template: MessageTemplate,
    usage: TemplateUsage,
    provider: 'META' | 'EVOLUTION',
): boolean {
    const variables = templateVariables(template.bodyText);
    const urlButtons = template.buttons.filter(button => button.type === 'URL');
    const buttonsFit =
        usage === 'invitation'
            ? urlButtons.length > 0 && urlButtons.every(button => !button.url.includes('{{'))
            : urlButtons.length === 0;
    return (
        buttonsFit &&
        template.status === (provider === 'EVOLUTION' ? 'READY' : 'APPROVED') &&
        template.category === 'UTILITY' &&
        !template.requiresExtraParameters &&
        variables.length === 3 &&
        variables.every((number, index) => number === index + 1) &&
        (provider === 'EVOLUTION' || !template.headerFormat || template.headerFormat === 'TEXT') &&
        templateVariables(template.headerText ?? '').length === 0
    );
}
