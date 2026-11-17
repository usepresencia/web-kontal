'use client';

import { FILTER_PILL_CLASS } from '@/lib/_components/filter-field';
import { Pagination } from '@/lib/_components/pagination';
import { PillInput, PillSelect } from '@/lib/_components/pill-fields';
import { Button } from '@/lib/_components/ui/button';
import { cn } from '@/lib/_utils/cn';
import { maskInternationalPhone, toInternationalPhone } from '@/lib/_utils/document';
import {
    LINK_FIELDS,
    VARIABLE_FIELD_LABELS,
    type LinkField,
    type TemplateButton,
} from '@/lib/api/schemas/whatsapp-template';
import { SITE } from '@/lib/config/site';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { useState, type Dispatch, type SetStateAction } from 'react';
import { FieldPicker } from './whatsapp-template-variable-field-picker';

const PAGE_SIZE = 3;
/** URL fixa do botão de site: o `{{1}}` recebe o caminho do link escolhido. */
const APP_LINK_URL = `${SITE.url}/{{1}}`;
const LINK_GROUPS = [{ label: 'Links do Kontal', fields: LINK_FIELDS }];

const BUTTON_TYPE_OPTIONS = [
    { value: 'QUICK_REPLY', label: 'Resposta rápida' },
    { value: 'URL', label: 'Abrir site' },
    { value: 'PHONE_NUMBER', label: 'Ligar' },
];

/** Limite de botões: a Evolution aceita 3 respostas rápidas ou 2 quando há botão de ação; a Meta, 10. */
function maxButtons(isEvolution: boolean, buttons: TemplateButton[]): number {
    if (!isEvolution) return 10;
    return buttons.some(button => button.type !== 'QUICK_REPLY') ? 2 : 3;
}

/** Botão do novo tipo, mantendo o texto já digitado. */
function withType(button: TemplateButton, type: string): TemplateButton {
    if (type === 'URL') return { type: 'URL', text: button.text };
    if (type === 'PHONE_NUMBER')
        return { type: 'PHONE_NUMBER', text: button.text, phoneNumber: '' };
    return { type: 'QUICK_REPLY', text: button.text };
}

function typeLabel(type: string): string {
    return BUTTON_TYPE_OPTIONS.find(option => option.value === type)?.label ?? type;
}

/** Lista editável dos botões do template, com tipo, texto e destino de cada um. */
export function WhatsAppTemplateButtons({
    buttons,
    onChange,
    isEvolution,
}: {
    buttons: TemplateButton[];
    onChange: Dispatch<SetStateAction<TemplateButton[]>>;
    isEvolution: boolean;
}) {
    const [expanded, setExpanded] = useState<number | null>(null);
    const [page, setPage] = useState(1);
    const lastPage = Math.max(1, Math.ceil(buttons.length / PAGE_SIZE));
    const current = Math.min(page, lastPage);
    const firstIndex = (current - 1) * PAGE_SIZE;
    const update = (index: number, value: Partial<TemplateButton>) =>
        onChange(current =>
            current.map((button, i) =>
                i === index ? ({ ...button, ...value } as TemplateButton) : button,
            ),
        );
    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h4 className="text-muted-foreground text-xs font-medium uppercase">Botões</h4>
                <Button
                    type="button"
                    variant="cancel"
                    size="action"
                    disabled={buttons.length >= maxButtons(isEvolution, buttons)}
                    onClick={() => {
                        onChange(items => [...items, { type: 'QUICK_REPLY', text: '' }]);
                        setExpanded(buttons.length);
                        setPage(Math.floor(buttons.length / PAGE_SIZE) + 1);
                    }}
                >
                    <Plus className="size-4" />
                    Adicionar
                </Button>
            </div>
            {buttons.slice(firstIndex, firstIndex + PAGE_SIZE).map((button, offset) => {
                const index = firstIndex + offset;
                const open = expanded === index;
                return (
                    <div key={index} className="bg-background min-w-0 rounded-2xl">
                        <div className="flex items-center gap-2 p-4">
                            <button
                                type="button"
                                aria-expanded={open}
                                aria-controls={`button-panel-${index}`}
                                onClick={() => setExpanded(open ? null : index)}
                                className="focus-visible:ring-ring flex min-w-0 flex-1 items-center gap-2 rounded-xl text-left focus-visible:ring-2 focus-visible:outline-none"
                            >
                                <span className="bg-card text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-xl text-xs font-medium shadow-sm">
                                    {index + 1}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="text-foreground block truncate text-xs font-semibold">
                                        {button.text || 'Botão sem texto'}
                                    </span>
                                    <span className="text-muted-foreground block truncate text-xs">
                                        {typeLabel(button.type)}
                                    </span>
                                </span>
                                <ChevronDown
                                    className={cn(
                                        'text-muted-foreground size-4 shrink-0 transition-transform',
                                        open && 'rotate-180',
                                    )}
                                    aria-hidden="true"
                                />
                            </button>
                            <Button
                                type="button"
                                variant="cancel"
                                size="icon"
                                aria-label={`Remover botão ${index + 1}`}
                                onClick={() => {
                                    onChange(items => items.filter((_, i) => i !== index));
                                    setExpanded(null);
                                }}
                            >
                                <Trash2 className="size-4" />
                            </Button>
                        </div>
                        {open && (
                            <div
                                id={`button-panel-${index}`}
                                className="min-w-0 space-y-3 px-4 pb-4"
                            >
                                <div className="flex items-end gap-2">
                                    <div className="min-w-0 flex-1">
                                        <PillSelect
                                            className={FILTER_PILL_CLASS}
                                            label={`Tipo do botão ${index + 1}`}
                                            name={`button-type-${index}`}
                                            value={button.type}
                                            onChange={value =>
                                                onChange(current =>
                                                    current.map((b, i) =>
                                                        i === index ? withType(b, value) : b,
                                                    ),
                                                )
                                            }
                                            options={BUTTON_TYPE_OPTIONS}
                                        />
                                    </div>
                                </div>
                                <PillInput
                                    label="Texto do botão"
                                    name={`button-text-${index}`}
                                    value={button.text}
                                    onChange={e => update(index, { text: e.target.value })}
                                    required
                                    maxLength={25}
                                    className={FILTER_PILL_CLASS}
                                />
                                {button.type === 'URL' && (
                                    <div className="space-y-1.5">
                                        <FieldPicker
                                            number={index + 1}
                                            label={`Link do botão ${index + 1}`}
                                            fixedValue={APP_LINK_URL}
                                            groups={LINK_GROUPS}
                                            field={button.link ?? null}
                                            onPick={field =>
                                                update(index, { link: field as LinkField })
                                            }
                                            onClear={() => update(index, { link: undefined })}
                                        />
                                        <p className="text-muted-foreground text-xs">
                                            {button.link
                                                ? `Preenchido com: ${VARIABLE_FIELD_LABELS[button.link]}`
                                                : 'Escolha o link do Kontal que preenche o {{1}}.'}
                                        </p>
                                    </div>
                                )}
                                {button.type === 'PHONE_NUMBER' && (
                                    <PillInput
                                        label="Telefone com código do país"
                                        name={`button-phone-${index}`}
                                        value={maskInternationalPhone(button.phoneNumber)}
                                        onChange={e =>
                                            update(index, {
                                                phoneNumber: toInternationalPhone(e.target.value),
                                            })
                                        }
                                        type="tel"
                                        inputMode="tel"
                                        placeholder="+55 (00) 00000-0000"
                                        required
                                        className={FILTER_PILL_CLASS}
                                    />
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
            {buttons.length > PAGE_SIZE && (
                <Pagination
                    page={current}
                    pageSize={PAGE_SIZE}
                    total={buttons.length}
                    onPageChange={next => {
                        setPage(next);
                        setExpanded((next - 1) * PAGE_SIZE);
                    }}
                />
            )}
        </div>
    );
}
