import {
    editableButtons,
    type MessageTemplate,
    type TemplateButton,
    type TemplateDraft,
    type TemplateVariable,
} from '@/lib/api/schemas/whatsapp-template';
import { useCallback, useState } from 'react';

/** Campos preenchidos no formulário de template. */
export interface TemplateFields {
    name: string;
    category: TemplateDraft['category'];
    language: string;
    body: string;
    headerMode: string;
    headerText: string;
    footer: string;
    buttons: TemplateButton[];
    examples: Record<number, string>;
    mappings: Record<number, TemplateVariable>;
    linkPreview: boolean;
    file: File | null;
    expiry: string;
}

/** Campos iniciais: vazios, ou copiados do template de origem ao editar ou duplicar. */
export function initialTemplateFields(
    source: MessageTemplate | undefined,
    mode: 'create' | 'edit' | 'duplicate',
): TemplateFields {
    return {
        name: source ? source.name + (mode === 'duplicate' ? '_copia' : '') : '',
        category: (source?.category as TemplateDraft['category']) ?? 'UTILITY',
        language: source?.language ?? 'pt_BR',
        body: source?.bodyText ?? '',
        headerMode: source?.headerFormat ?? 'NONE',
        headerText: source?.headerText ?? '',
        footer: source?.footerText ?? '',
        buttons: editableButtons(source?.buttons ?? []),
        examples: {},
        mappings: Object.fromEntries(
            (source?.variables ?? []).map((value, index) => [index + 1, value]),
        ),
        linkPreview: source?.linkPreview ?? true,
        file: null,
        expiry: '10',
    };
}

/** Valor novo de um campo, ou função que o calcula a partir do valor atual. */
type FieldUpdate<V> = V | ((current: V) => V);

/** Estado do formulário de template: os campos e uma função que troca um deles. */
export function useTemplateFields(
    source: MessageTemplate | undefined,
    mode: 'create' | 'edit' | 'duplicate',
) {
    const [fields, setFields] = useState(() => initialTemplateFields(source, mode));
    const set = useCallback(
        <K extends keyof TemplateFields>(key: K, update: FieldUpdate<TemplateFields[K]>) =>
            setFields(current => ({
                ...current,
                [key]:
                    typeof update === 'function'
                        ? (update as (value: TemplateFields[K]) => TemplateFields[K])(current[key])
                        : update,
            })),
        [],
    );
    return [fields, set] as const;
}
