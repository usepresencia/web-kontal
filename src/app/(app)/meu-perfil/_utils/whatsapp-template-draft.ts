import { templateVariables, type TemplateDraft } from '@/lib/api/schemas/whatsapp-template';
import type { TemplateFields } from '../_hooks/use-template-fields';

/** Monta o rascunho enviado à API a partir dos campos do formulário e do cabeçalho já resolvido. */
export function buildTemplateDraft(
    fields: TemplateFields,
    options: { auth: boolean; isEvolution: boolean; header: TemplateDraft['header'] },
): TemplateDraft {
    const { auth, isEvolution, header } = options;
    const variables = templateVariables(fields.body);
    return {
        name: fields.name,
        language: fields.language,
        category: fields.category,
        bodyText: auth ? '' : fields.body,
        bodyExamples: auth || isEvolution ? [] : variables.map(number => fields.examples[number]),
        buttons: auth ? [] : fields.buttons,
        variables: auth
            ? []
            : variables.map(number => fields.mappings[number] ?? { source: 'MANUAL' }),
        ...(header ? { header } : {}),
        ...(!auth && fields.footer ? { footerText: fields.footer } : {}),
        ...(isEvolution && !fields.linkPreview ? { linkPreview: false } : {}),
        ...(auth
            ? { securityRecommendation: true, codeExpirationMinutes: Number(fields.expiry) }
            : {}),
    };
}
