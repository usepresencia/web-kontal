import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { PillSelect } from '@/lib/_components/pill-fields';
import { Button } from '@/lib/_components/ui/button';
import { templateVariables, type MessageTemplate } from '@/lib/api/schemas/whatsapp-template';
import { Send } from 'lucide-react';
import { useState } from 'react';
import {
    fillTemplate,
    isFullyMapped,
    prefillVariables,
    type VariableContext,
} from '../_utils/conversation-variables';

/** Escolha de um template pronto para envio; as variáveis são preenchidas pelo mapeamento do cadastro. */
export function ConversationTemplateSender({
    templates,
    context,
    pending,
    onSend,
    onCancel,
}: {
    templates: MessageTemplate[];
    context: VariableContext;
    pending: boolean;
    onSend: (template: MessageTemplate, parameters: string[]) => void;
    onCancel: () => void;
}) {
    const [templateId, setTemplateId] = useState('');
    const ready = templates.filter(isFullyMapped);
    const template = ready.find(item => item.id === templateId);
    const values = template ? prefillVariables(template, context) : {};
    const parameters = template ? templateVariables(template.bodyText).map(n => values[n]) : [];
    const complete = !!template && parameters.every(value => value?.trim());
    return (
        <form
            aria-label="Enviar template"
            className="space-y-4"
            onSubmit={event => {
                event.preventDefault();
                if (template && complete) onSend(template, parameters);
            }}
        >
            {ready.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                    Nenhum template pronto para envio. Mapeie as variáveis dos templates aprovados
                    em Meu perfil.
                </p>
            ) : (
                <PillSelect
                    className={FILTER_PILL_CLASS}
                    label="Template"
                    name="conversation-template"
                    value={templateId}
                    onChange={setTemplateId}
                    options={ready.map(item => ({ value: item.id, label: item.name }))}
                />
            )}
            {template && (
                <p className="bg-background/70 text-foreground rounded-2xl p-4 text-sm break-words whitespace-pre-wrap">
                    {fillTemplate(template, values)}
                </p>
            )}
            <div className="flex flex-wrap justify-end gap-3">
                <Button type="button" variant="cancel" size="action" onClick={onCancel}>
                    Cancelar
                </Button>
                <Button type="submit" variant="save" size="action" disabled={!complete || pending}>
                    <Send className="text-accent size-4" aria-hidden="true" />
                    Enviar template
                </Button>
            </div>
        </form>
    );
}
